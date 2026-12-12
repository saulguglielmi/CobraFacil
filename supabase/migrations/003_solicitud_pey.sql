begin;

-- La misma clave de intento no puede emitir dos solicitudes en Pey.
create function public.reservar_solicitud_pey(
  intento uuid, comercio uuid, propietario uuid, destino text,
  centavos bigint, detalle text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare cuenta uuid;
begin
  perform 1 from public.comercios
    where id = comercio and propietario_id = propietario and clabe = destino
    for share;
  if not found then raise exception 'Destino no autorizado'; end if;

  insert into public.cuentas(comercio_id, concepto, total_centavos, es_demo)
    values (comercio, detalle, centavos, false) returning id into cuenta;
  insert into public.solicitudes(id, cuenta_id, importe_centavos)
    values (intento, cuenta, centavos);
  return cuenta;
end $$;

revoke all on function public.reservar_solicitud_pey(uuid,uuid,uuid,text,bigint,text)
  from public, anon, authenticated;
grant execute on function public.reservar_solicitud_pey(uuid,uuid,uuid,text,bigint,text)
  to service_role;
commit;
