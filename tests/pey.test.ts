import {handle} from '../supabase/functions/crear-cobro/handler.ts';
const comercio=crypto.randomUUID(), intento=crypto.randomUUID();
const clabe='032180000118359719';
const png='iVBORw0KGgo-fixture';
const suffix=comercio.replaceAll('-','');
const draft={accion:'crear',comercio,intento,concepto:'Café',centavos:18000};
const query={accion:'consultar',comercio,intento};

function fixture(mode='') {
  const env: Record<string,string>={
    SUPABASE_URL:'https://test.invalid', SUPABASE_SERVICE_ROLE_KEY:'fixture',
    PEY_COMERCIOS:JSON.stringify({[comercio]:{clabe,apiKey:'commercial'}}),
    ['PEY_DEMO_'+suffix]:'demo-key',
    ['PEY_WEBHOOK_'+suffix]:'test',
  };
  if(mode==='unsigned') delete env['PEY_WEBHOOK_'+suffix];
  const calls:string[]=[];
  const payloads:Record<string,unknown>[]=[];
  let reserved=false;
  const record:Record<string,unknown>={id:intento,concepto:'Café',centavos:18000,demo:mode==='demo',
    referencia:null,estado:'pendiente',vence:'2026-12-01T10:00:00Z',ahora:'2026-12-01T09:59:00Z'};
  const send=async (url: RequestInfo|URL, opts?:RequestInit)=>{
    const path=new URL(String(url)).pathname;
    calls.push(path);
    const value=JSON.parse(String(opts?.body??'{}'));
    if(path==='/auth/v1/user') return Response.json({id:crypto.randomUUID()});
    if(path==='/rest/v1/comercios') return Response.json(mode==='foreign'?[]:[{
      clabe:mode==='demo'?'012180015826225713':mode==='changed'?'other':clabe,es_demo:mode==='demo'}]);
    if(path.endsWith('/iniciar_codi') || path.endsWith('/iniciar_parte_codi')){
      if(path.endsWith('/iniciar_parte_codi')) record.parte=intento;
      const created=!reserved;
      reserved=true;
      if(created) record.centavos=value.centavos;
      return Response.json(created);
    }
    if(path.endsWith('/estado_codi'))return Response.json(reserved?record:null);
    if(path.endsWith('/resolver_codi')){
      if(value.resultado==='emitida') Object.assign(record,{referencia:value.referencia,imagen:value.imagen});
      else record.estado=value.resultado;
      return Response.json(true);
    }
    if(path==='/transaction/codi/qr/ref') return Response.json({items:mode==='activity'?[{status:'PAID'}]:[]});
    if(path!=='/codi/qr') throw Error('Ruta inesperada');
    payloads.push(value);
    if(mode==='demo' && new Headers(opts?.headers).get('authorization')!=='Bearer demo-key') throw Error();
    if(mode==='timeout') throw Error();
    if(mode==='disabled') return Response.json({error:{type:'INVALID_STATE',message:'API key does not have CoDi enabled'}},{status:400});
    return Response.json({id:'ref',qrImage:mode==='no-image'?null:png},{status:201});
  };
  const run=async (body:unknown=draft)=>{
    const response=await handle(new Request('https://test.invalid',{method:'POST',
      headers:mode==='anonymous'?{}:{Authorization:'Bearer fixture'},body:JSON.stringify(body)}),
      name=>env[name],send as typeof fetch);
    return {status:response.status,data:await response.json()};
  };
  return {run,calls,payloads,record};
}
for(const field of [{tipo:'enlace'},{tipo:'efectivo'},{parte:intento},{estado:'liquidada'},{centavos:9999901},{centavos:0},{centavos:1.5},{metodo:'mixto'}]){
  Deno.test('Rechaza '+JSON.stringify(field),async()=>{
    const f=fixture();
    if((await f.run({...draft,...field})).status!==400 || f.calls.length) throw Error();
  });
}
for(const scenario of ['anonymous','foreign','unsigned','changed']){
  Deno.test('Bloqueo '+scenario,async()=>{
    const f=fixture(scenario);
    if((await f.run()).status<400 || f.payloads.length) throw Error();
  });
}
Deno.test('Doble envío, importe, vigencia y recuperación del mismo QR',async()=>{
  const f=fixture();
  const results=await Promise.all([f.run(),f.run()]);
  const qr=await f.run(query);
  if(results.some(r=>r.status!==200)||f.payloads.length!==1 || f.payloads[0].amount!==180 ||
    f.payloads[0].expiration!==600 || qr.data.imagen!==png || qr.data.referencia!=='ref') throw Error();
  if((await f.run({...draft,centavos:111})).status!==409) throw Error();
});
Deno.test('Demo aislada con un centavo',async()=>{
  const f=fixture('demo');
  if((await f.run({...draft,centavos:1})).status!==200 || f.payloads[0].amount!==0.01) throw Error();
});
Deno.test('Respuesta perdida no provoca otro POST',async()=>{
  const f=fixture('timeout');
  if((await f.run()).status!==502 || (await f.run()).data.estado!=='en_revision'||f.payloads.length!==1) throw Error();
});
Deno.test('Rechazo definitivo cancela',async()=>{
  const f=fixture('disabled');
  if((await f.run()).data.error!=='codi_inactivo'||f.record.estado!=='cancelada') throw Error();
});
Deno.test('Imagen ausente conserva referencia',async()=>{
  const f=fixture('no-image');
  const r=await f.run();
  if(r.data.imagen!==null||r.data.referencia!=='ref') throw Error();
});
Deno.test('Expiración requiere consulta sin actividad',async()=>{
  const f=fixture();
  await f.run();
  f.record.ahora=f.record.vence;
  if((await f.run(query)).data.estado!=='expirada'||f.payloads.length!==1) throw Error();
});
Deno.test('Actividad externa oculta QR y espera firma',async()=>{
  const f=fixture('activity');
  await f.run();
  const r=await f.run(query);
  if(!r.data.actividad || r.data.imagen || r.data.estado!=='pendiente') throw Error();
});

Deno.test('Parte fija usa reserva dedicada y recupera la misma solicitud',async()=>{
  const f=fixture();
  const part={...draft,accion:'parte',centavos:1500};
  const r=await f.run(part);
  const again=await f.run(part);
  if(r.status!==200||again.status!==200||f.payloads.length!==1||f.payloads[0].amount!==15||
    !f.calls.some(p=>p.endsWith('/iniciar_parte_codi')))throw Error();
});
for(const accion of ['crear','parte']){
  Deno.test('Pey admite pesos con destino aislado y sin duplicar '+accion,async()=>{
    const f=fixture('demo');
    const body={...draft,accion,centavos:125};
    if((await f.run(body)).status!==200||(await f.run(body)).status!==200||
      f.payloads.length!==1||f.payloads[0].amount!==1.25||
      (f.payloads[0].metadata as {entorno:string}).entorno!=='demo')throw Error();
  });
}
