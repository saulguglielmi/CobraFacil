begin;
do $$
declare
  usuario uuid := gen_random_uuid();
  negocio uuid;
  intento uuid := gen_random_uuid();
  cuenta uuid;
begin
  insert into auth.users(id) values (usuario);
  insert into public.comercios(propietario_id, nombre, clabe)
    values(usuario, 'Prueba', '032180000118359719') returning id into negocio;
  if has_function_privilege('authenticated','public.reservar_solicitud_pey(uuid,uuid,uuid,text,bigint,text)','execute')
    then raise exception 'Permiso indebido'; end if;
  set local role service_role;
  begin
    perform public.reservar_solicitud_pey(intento,negocio,gen_random_uuid(),'032180000118359719',1234,'Prueba');
    raise exception 'Acceso indebido' using errcode='22000';
  exception when raise_exception then null; end;
  cuenta := public.reservar_solicitud_pey(intento,negocio,usuario,'032180000118359719',1234,'Prueba');
  begin
    perform public.reservar_solicitud_pey(intento,negocio,usuario,'032180000118359719',1234,'Prueba');
    raise exception 'Solicitud duplicada';
  exception when unique_violation then null; end;
  if (select count(*) from public.cuentas where comercio_id=negocio) <> 1
    or not exists(select from public.solicitudes where id=intento and cuenta_id=cuenta and estado='pendiente')
    then raise exception 'Reserva inválida'; end if;
  reset role;
end $$;
rollback;
