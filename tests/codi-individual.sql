begin;
do $$
declare
  u uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); m uuid; s uuid:=gen_random_uuid();
  t uuid:=gen_random_uuid(); x uuid:=gen_random_uuid(); ctx jsonb; info jsonb;
  destino text:='032180000118359719';
begin
  insert into auth.users(id) values(u),(b);
  insert into public.comercios(propietario_id,nombre,clabe) values(u,'Tienda',destino) returning id into m;
  ctx:=jsonb_build_object('entorno','comercial','moneda','MXN','comercio',m);
  if has_function_privilege('authenticated','public.registrar_efectivo(uuid,uuid,bigint,bigint)','execute')
    or has_function_privilege('authenticated','public.dividir_cuenta(uuid,uuid,text,bigint,bigint[])','execute')
    or has_function_privilege('service_role','public.reservar_parte_pey(uuid,uuid,uuid,text,bigint,uuid)','execute')
    or has_function_privilege('authenticated','public.conciliar_codi(uuid,text,text,text,bigint,text,jsonb)','execute')
    then raise exception 'Permisos indebidos'; end if;
  set local role service_role;
  begin
    perform public.iniciar_codi(s,m,b,destino,18000,'Café',false);
    raise exception 'Cruce' using errcode='22000';
  exception when raise_exception then null; end;
  if not public.iniciar_codi(s,m,u,destino,18000,'Café',false) then raise exception 'Alta'; end if;
  if public.iniciar_codi(s,m,u,destino,18000,'Café',false) then raise exception 'Duplicada'; end if;
  if (select count(*) from public.cuentas where comercio_id=m)<>1 then raise exception 'Huérfana'; end if;
  perform public.resolver_codi(s,m,'emitida','qr-a','fixture');
  if public.resolver_codi(s,m,'expirada') then raise exception 'Expiración prematura'; end if;
  perform public.iniciar_codi(t,m,u,destino,18000,'Otro café',false);
  perform public.resolver_codi(t,m,'emitida','qr-b','fixture2');
  perform public.iniciar_codi(x,m,u,destino,18000,'Tercera',false);
  perform public.resolver_codi(x,m,'emitida','qr-c','fixture3');
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.estado_codi(m,s) is not null then raise exception 'Consulta cruzada'; end if;
  perform set_config('request.jwt.claim.sub',u::text,true);
  info:=public.estado_codi(m,s);
  if info->>'imagen' is distinct from 'fixture' then raise exception 'Recuperación'; end if;
  reset role;
  update public.solicitudes set expira_en=now()-interval '1 second' where id=t;
  set local role service_role;
  if public.conciliar_codi(m,'a','qr-a','tx-a',18000,s::text,ctx)<>'confirmado'
    then raise exception 'Confirmación'; end if;
  if public.conciliar_codi(m,'b','qr-a','tx-a',18000,s::text,ctx)<>'duplicado'
    then raise exception 'Duplicado'; end if;
  if public.conciliar_codi(m,'c','qr-a','tx-extra',18000,s::text,ctx)<>'revision'
    then raise exception 'Segundo pago'; end if;
  if not public.resolver_codi(t,m,'expirada') then raise exception 'Vencimiento'; end if;
  if public.conciliar_codi(m,'d','qr-b','tx-late',18000,t::text,ctx)<>'revision'
    then raise exception 'Pago tardío'; end if;
  if public.conciliar_codi(m,'e','qr-c','tx-context',18000,x::text,ctx||'{"entorno":"demo"}'::jsonb)<>'revision'
    then raise exception 'Entorno incorrecto'; end if;
  reset role;
  if (select count(*) from public.pagos where solicitud_id in(s,x))<>1 or
     (select count(*) from public.pagos where solicitud_id=t)>1 or
     not exists(select from public.solicitudes where id=s and estado='confirmada' and entrega is null)
     or not exists(select from public.solicitudes where id=t and estado='en_revision')
     then raise exception 'Saldos incorrectos'; end if;
end $$;
rollback;
