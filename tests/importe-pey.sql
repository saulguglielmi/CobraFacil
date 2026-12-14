begin;
do $$
declare
  u uuid:=gen_random_uuid(); m uuid; a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
  p uuid; destino text:='012180015826225713'; ctx jsonb;
begin
  insert into auth.users(id) values(u);
  insert into public.comercios(propietario_id,nombre,clabe,es_demo)
    values(u,'Pey',destino,true) returning id into m;
  if not public.iniciar_codi(a,m,u,destino,125,'Pedido',true) then raise exception 'Reserva'; end if;
  if not exists(select from public.cuentas c join public.solicitudes s on s.cuenta_id=c.id
    where c.es_demo and s.id=a and c.total_centavos=125) then raise exception 'Entorno'; end if;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform public.dividir_codi(b,m,'Mesa',200,2,null);
  select id into p from public.partes where cuenta_id=b and posicion=1;
  reset role;
  begin
    perform public.iniciar_parte_codi(p,m,u,destino,100,'Persona 1',false);
    raise exception 'Entorno incorrecto aceptado';
  exception when invalid_parameter_value then null; end;
  perform public.iniciar_parte_codi(p,m,u,destino,100,'Persona 1',true);
  perform public.resolver_codi(p,m,'emitida',p::text,'fixture');
  ctx:=jsonb_build_object('entorno','demo','moneda','MXN','comercio',m);
  perform public.conciliar_codi(m,'evento',p::text,'transaccion',100,p::text,ctx);
  if not exists(select from public.cuentas where id=b and es_demo and estado='pago_parcial')
    then raise exception 'Saldo incorrecto'; end if;
end $$;
rollback;
