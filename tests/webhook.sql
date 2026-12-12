begin;
do $$
declare
  usuario uuid:=gen_random_uuid(); negocio uuid; otro uuid:=gen_random_uuid();
  s uuid:=gen_random_uuid(); s2 uuid:=gen_random_uuid(); c uuid; c2 uuid;
begin
  if has_function_privilege('authenticated','public.confirmar_pey(uuid,text,text,text,bigint,text)','EXECUTE')
    or has_function_privilege('anon','public.confirmar_pey(uuid,text,text,text,bigint,text)','EXECUTE')
    or has_table_privilege('authenticated','public.eventos_pey','SELECT,INSERT,UPDATE')
    then raise exception 'Exceso de privilegios'; end if;
  insert into auth.users(id) values(usuario);
  insert into public.comercios(propietario_id,nombre,clabe) values(usuario,'Test','032180000118359719') returning id into negocio;
  set local role service_role;
  c:=public.reservar_solicitud_pey(s,negocio,usuario,'032180000118359719',123,'Test');
  c2:=public.reservar_solicitud_pey(s2,negocio,usuario,'032180000118359719',456,'Test');
  update public.solicitudes set referencia_pey=id::text where id in(s,s2);
  if public.confirmar_pey(otro,'a',s::text,'tx1',123,null)<>'desconocida' then raise exception 'Cruce'; end if;
  if public.confirmar_pey(negocio,'a',s::text,'tx1',123,s::text)<>'confirmado' then raise exception 'Confirmación'; end if;
  if public.confirmar_pey(negocio,'a',s::text,'tx1',123,s::text)<>'duplicado'
    or public.confirmar_pey(negocio,'b',s::text,'tx1',123,null)<>'duplicado'
    or public.confirmar_pey(negocio,'a',s::text,'tx2',123,null)<>'duplicado'
    then raise exception 'Fallo de idempotencia'; end if;
  if public.confirmar_pey(negocio,'c',s::text,'tx3',123,null)<>'revision' then raise exception 'Segundo pago'; end if;
  if public.confirmar_pey(negocio,'d',s2::text,'tx4',455,null)<>'revision' then raise exception 'Importe'; end if;
  if (select count(*) from public.pagos where cuenta_id in (c,c2))<>1
    or not exists(select from public.cuentas where id=c and estado='liquidada')
    or not exists(select from public.solicitudes where id=s and estado='confirmada')
    or not exists(select from public.cuentas where id=c2 and estado='en_revision')
    then raise exception 'Estado inconsistente'; end if;
  reset role;
end $$;
rollback;
