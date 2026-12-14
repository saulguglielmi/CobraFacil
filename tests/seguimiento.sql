begin;
do $$
declare
  u uuid:=gen_random_uuid(); otro uuid:=gen_random_uuid(); m uuid;
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); p uuid; q uuid;
  destino text:='032180000118359719'; ctx jsonb; r jsonb;
begin
  insert into auth.users(id) values(u),(otro);
  insert into public.comercios(propietario_id,nombre,clabe) values(u,'Tienda',destino) returning id into m;
  ctx:=jsonb_build_object('entorno','comercial','moneda','MXN','comercio',m);
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform public.dividir_codi(a,m,'Sin pagos',1000,2,null);
  perform public.dividir_codi(b,m,'Con pagos',2000,2,array[7500,2500]);
  perform set_config('request.jwt.claim.sub',otro::text,true);
  begin
    perform public.cerrar_seguimiento(m,a,0);
    raise exception 'Cierre ajeno';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  if public.cerrar_seguimiento(m,a,0)<>'abandonada' then raise exception 'Abandono'; end if;
  select id into p from public.partes where cuenta_id=b and posicion=1;
  select id into q from public.partes where cuenta_id=b and posicion=2;
  reset role;
  perform public.iniciar_parte_codi(p,m,u,destino,1500,'Persona 1',false);
  perform public.resolver_codi(p,m,'emitida',p::text,'fixture');
  perform public.conciliar_codi(m,'ev1',p::text,'t1',1500,p::text,ctx);
  perform public.iniciar_parte_codi(q,m,u,destino,500,'Persona 2',false);
  perform public.resolver_codi(q,m,'emitida',q::text,'fixture');
  set local role authenticated;
  begin
    perform public.cerrar_seguimiento(m,b,1500);
    raise exception 'QR vigente';
  exception when invalid_parameter_value then null; end;
  reset role;
  update public.solicitudes set expira_en=now()-interval '1 minute' where id=q;
  perform public.resolver_codi(q,m,'expirada');
  set local role authenticated;
  begin
    perform public.cerrar_seguimiento(m,b,0);
    raise exception 'Saldo obsoleto';
  exception when invalid_parameter_value then null; end;
  if public.cerrar_seguimiento(m,b,1500)<>'cerrada' then raise exception 'Cierre'; end if;
  r:=public.historial_comercial(m,null,'cerradas','todos','Con pagos');
  if r#>>'{cuentas,0,pendiente}' is distinct from '500' or r->>'por_cobrar'<>'0'
    then raise exception 'Saldo sin cobrar'; end if;
  reset role;
  if public.conciliar_codi(m,'ev2',q::text,'t2',500,q::text,ctx)<>'revision'
    or public.conciliar_codi(m,'ev3',q::text,'t2',500,q::text,ctx)<>'duplicado'
    then raise exception 'Pago tardío'; end if;
  set local role authenticated;
  r:=public.historial_comercial(m,null,'cobradas');
  if r#>>'{cuentas,0,recibido}' is distinct from '2000' or r#>>'{cuentas,0,pendiente}'<>'0'
    or r#>>'{cuentas,0,estado}'<>'en_revision' or r->>'pagos'<>'2' or r->>'liquidadas'<>'0'
    then raise exception 'Conciliación'; end if;
  reset role;
end $$;
rollback;
