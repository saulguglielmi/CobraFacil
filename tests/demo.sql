begin;
do $$
declare usuario uuid := gen_random_uuid(); negocio uuid; cuenta uuid;
begin
  insert into auth.users(id) values(usuario);
  insert into public.comercios(propietario_id,nombre,clabe,es_demo)
    values(usuario,'Demo','012180015826225713',true) returning id into negocio;
  perform set_config('request.jwt.claim.sub',usuario::text,true);
  set local role authenticated;
  if not exists(select from public.comercios where id=negocio and es_demo)
    then raise exception 'Perfil invisible'; end if;
  if has_column_privilege('public.comercios','es_demo','INSERT,UPDATE')
    then raise exception 'Permiso indebido'; end if;
  update public.comercios set nombre='Cambio' where id=negocio;
  if found then raise exception 'Demo editable'; end if;
  reset role;
  set local role service_role;
  begin
    perform public.reservar_solicitud_pey(gen_random_uuid(),negocio,usuario,'012180015826225713',2,'Demo');
    raise exception 'Importe indebido' using errcode='22000';
  exception when raise_exception then null; end;
  cuenta:=public.reservar_solicitud_pey(gen_random_uuid(),negocio,usuario,'012180015826225713',1,'Demo');
  if not exists(select from public.cuentas where id=cuenta and es_demo and total_centavos=1)
    then raise exception 'Reserva demo incorrecta'; end if;
  reset role;
end $$;
rollback;
