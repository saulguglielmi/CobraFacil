-- Ejecutar como administrador en una base de pruebas con ambas migraciones.
begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  owner_id uuid;
  other_id uuid;
  shop uuid;
begin
  insert into auth.users(id) values (a),(b);
  foreach owner_id in array array[a,b] loop
    other_id := case when owner_id = a then b else a end;
    perform set_config('request.jwt.claim.sub',owner_id::text,true);
    set local role authenticated;
    insert into public.comercios(nombre,giro,clabe) values ('Local','Venta',null)
      returning id into shop;
    if not exists(select from public.comercios where id = shop and propietario_id = owner_id)
      then raise exception 'Propietario incorrecto'; end if;
    update public.comercios set nombre='Nuevo', giro='Comida', clabe='032180000118359719' where id=shop;
    if not found then raise exception 'No se pudo editar'; end if;
    begin
      insert into public.comercios(nombre,propietario_id) values ('Ajeno',other_id);
      raise exception 'Se pudo asignar otro propietario';
    exception when insufficient_privilege then null; end;
    begin
      update public.comercios set propietario_id = other_id where id = shop;
      raise exception 'Se pudo transferir el comercio';
    exception when insufficient_privilege then null; end;
    if has_table_privilege('public.comercios','DELETE') or
       has_table_privilege('public.pagos','INSERT,UPDATE,DELETE')
       then raise exception 'Permisos excesivos'; end if;
    perform set_config('request.jwt.claim.sub',other_id::text,true);
    if exists(select from public.comercios where id=shop) then raise exception 'Lectura ajena'; end if;
    update public.comercios set clabe=null where id=shop;
    if found then raise exception 'Escritura ajena'; end if;
    reset role;
    raise notice 'OK perfil propio y aislamiento para %',owner_id;
  end loop;
  if has_any_column_privilege('anon','public.comercios','INSERT,UPDATE,SELECT')
    then raise exception 'Acceso anónimo'; end if;
end $$;
rollback;
