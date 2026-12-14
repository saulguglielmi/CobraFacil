begin;
do $$
declare
  p uuid;
  u uuid:=gen_random_uuid(); m uuid; a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
  destino text:='032180000118359719'; ctx jsonb;
begin
  insert into auth.users(id) values(u);
  insert into public.comercios(propietario_id,nombre,clabe) values(u,'Local',destino) returning id into m;
  begin
    perform public.iniciar_codi(b,m,u,destino,9999901,'Tope',false);
    raise exception 'Se permitió más del máximo';
  exception when invalid_parameter_value then null; end;
  perform public.iniciar_codi(a,m,u,destino,9999900,'Pedido',false);
  perform public.resolver_codi(a,m,'emitida',a::text,'fixture');
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.cancelar_cobro(m,null,0,a);
    raise exception 'Cancelación ajena';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  begin
    perform public.dividir_codi(b,m,'Tope',9999901,2,null);
    raise exception 'División sobre el máximo';
  exception when invalid_parameter_value then null; end;
  if public.cancelar_cobro(m,null,0,a)<>'cancelada' then raise exception 'Estado'; end if;
  if public.estado_codi(m,a)->>'imagen' is not null
    or (public.historial_comercial(m,null,'canceladas','todos','99999')->>'cantidad')::int<>1
    then raise exception 'Cancelación'; end if;
  reset role;
  ctx:=jsonb_build_object('entorno','comercial','moneda','MXN','comercio',m);
  if public.conciliar_codi(m,'ev',a::text,'tx',9999900,a::text,ctx)<>'revision'
    or exists(select from public.pagos where solicitud_id=a)
    then raise exception 'Pago posterior'; end if;
  set local role authenticated;
  perform public.dividir_codi(b,m,'Parcial',200,2,null);
  select id into p from public.partes where cuenta_id=b and posicion=1;
  reset role;
  perform public.iniciar_parte_codi(p,m,u,destino,100,'Persona 1',false);
  perform public.resolver_codi(p,m,'emitida',p::text,'fixture');
  perform public.conciliar_codi(m,'ev2',p::text,'tx2',100,p::text,ctx);
  set local role authenticated;
  begin
    perform public.cancelar_cobro(m,b,0);
    raise exception 'Se aceptó un saldo obsoleto';
  exception when invalid_parameter_value then null; end;
  if public.cancelar_cobro(m,b,100)<>'cerrada' then raise exception 'Falta cierre'; end if;
  if (public.historial_comercial(m,null,'cerradas')->'cuentas'->0->>'recibido')::int is distinct from 100
    then raise exception 'Se perdió el pago parcial'; end if;
end $$;
rollback;
