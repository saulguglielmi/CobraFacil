type Env = (name: string) => string | undefined;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const reply = (body: unknown, status = 200) =>
  Response.json(body, {status, headers: {'Cache-Control':'no-store'}});
const fail = (error:string, status:number) => reply({error},status);

export async function handle(req: Request, env: Env, send = fetch) {
  if (req.method !== 'POST') return fail('metodo',405);
  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return fail('sesion',401);
  const body = await req.json().catch(()=>null);
  const {comercio,intento,accion,centavos,concepto} = body ?? {};
  const split = accion === 'parte';
  const create = accion === 'crear' || split;
  const allowed = create ? ['comercio','intento','accion','centavos','concepto'] : ['comercio','intento','accion'];
  if ((!create && accion !== 'consultar') || typeof comercio !== 'string' || !uuid.test(comercio) ||
      typeof intento !== 'string' || !uuid.test(intento) || Object.keys(body).some(k=>!allowed.includes(k)) ||
      (create && (!Number.isSafeInteger(centavos) || centavos<1 || centavos>99999999999 ||
        typeof concepto !== 'string' || concepto.length>40))) return fail('datos',400);

  const base = env('SUPABASE_URL');
  const headers = {authorization, apikey:env('SUPABASE_ANON_KEY')!};
  const key = env('SUPABASE_SERVICE_ROLE_KEY')!;
  const get = (path:string) => send(base+path,{headers,signal:AbortSignal.timeout(10000)});
  async function rpc(name:string, values:unknown, user=false) {
    const response=await send(base+'/rest/v1/rpc/'+name,{
      method:'POST',body:JSON.stringify(values),signal:AbortSignal.timeout(10000),
      headers:{...(user?headers:{authorization:'Bearer '+key,apikey:key}),'Content-Type':'application/json'},
    });
    if (!response.ok) throw Error();
    return response.json();
  }
  const resolve = (resultado:string, extra={})=>rpc('resolver_codi',{intento,comercio,resultado,...extra});
  const status = ()=>rpc('estado_codi',{negocio:comercio,intento},true);
  let reserved=false;
  try {
    const auth=await get('/auth/v1/user');
    if(!auth.ok) return fail('sesion',401);
    const {id:propietario}=await auth.json();
    const shops=await get('/rest/v1/comercios?select=clabe,es_demo&id=eq.'+comercio+'&propietario_id=eq.'+propietario);
    if(!shops.ok) return fail('consulta',503);
    const [shop]=await shops.json();
    if(!shop) return fail('comercio',403);
    const demo=shop.es_demo;
    if(create && demo && (split || centavos!==1)) return fail('limite_demo',400);
    const suffix=comercio.replaceAll('-','');
    const config=demo ? {clabe:'012180015826225713',apiKey:env('PEY_DEMO_'+suffix)}
      : JSON.parse(env('PEY_COMERCIOS')||'{}')[comercio];
    if(!config?.apiKey || !shop.clabe || shop.clabe!==config.clabe || !env('PEY_WEBHOOK_'+suffix))
      return fail('pendiente',409);
    const peyHeaders={Authorization:'Bearer '+config.apiKey,'Content-Type':'application/json'};
    if(!create){
      const current=await status();
      if(!current || current.demo!==demo) return fail('desconocida',404);
      if(current.estado!=='pendiente'||!current.referencia) return reply(current);
      const response=await send('https://api.pey.mx/transaction/codi/qr/'+encodeURIComponent(current.referencia),{
        headers:peyHeaders,redirect:'error',signal:AbortSignal.timeout(10000),
      });
      if(!response.ok) return fail('consulta',503);
      const {items,nextToken}=await response.json();
      if(!Array.isArray(items)) return fail('consulta',503);
      // The signed webhook is the only writer of credits. Any provider activity
      // suppresses the QR until verified. A partial page cannot prove absence.
      if(items.length || nextToken) return reply({...await status(),imagen:null,actividad:true});
      if(Date.parse(current.vence)<=Date.parse(current.ahora)) await resolve('expirada');
      return reply(await status());
    }
    const detalle=concepto.trim()||'Cobro';
    const created=await rpc(split?'iniciar_parte_codi':'iniciar_codi',{intento,comercio,propietario,destino:shop.clabe,centavos,detalle,demo});
    if(created!==true) {
      const prior=await status();
      if(!prior || prior.demo!==demo || !!prior.parte!==split || prior.centavos!==centavos || prior.concepto!==detalle)
        return fail('revision',409);
      return reply(prior);
    }
    reserved=true;
    const response=await send('https://api.pey.mx/codi/qr',{
      method:'POST',redirect:'error',headers:peyHeaders,signal:AbortSignal.timeout(15000),
      body:JSON.stringify({amount:centavos/100,concept:detalle,expiration:600,generateImage:true,
        metadata:{solicitud:intento,comercio,moneda:'MXN',entorno:demo?'demo':'comercial'}}),
    });
    const result=await response.json();
    if(response.status===400 && result?.error?.type==='INVALID_STATE' &&
      result.error.message==='API key does not have CoDi enabled'){
      if(!await resolve('cancelada')) throw Error();
      return fail('codi_inactivo',409);
    }
    if(!response.ok || typeof result.id!=='string' || !result.id.trim()) throw Error();
    // Even if Pey could not render the PNG, preserve its identifier for reconciliation.
    const imagen=typeof result.qrImage==='string' && result.qrImage.startsWith('iVBORw0KGgo')
      ? result.qrImage : null;
    if(!await resolve('emitida',{referencia:result.id,imagen})) throw Error();
    reserved=false;
    return reply(await status());
  } catch {
    if(reserved) await resolve('en_revision').catch(()=>{});
    return fail(reserved?'revision':'conexion',reserved?502:503);
  }
}
