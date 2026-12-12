begin;

alter table public.comercios add column es_demo boolean not null default false;
alter table public.comercios add constraint destino_demo
  check (not es_demo or (clabe is not null and clabe='012180015826225713'));
create unique index demo_por_propietario on public.comercios(propietario_id) where es_demo;

-- Sólo el servidor puede crear o cambiar un perfil de demostración.
alter policy editar_comercio_propio on public.comercios
  using (propietario_id = (select auth.uid()) and not es_demo)
  with check (propietario_id = (select auth.uid()) and not es_demo);

create or replace function public.reservar_solicitud_pey(
  intento uuid, comercio uuid, propietario uuid, destino text,
  centavos bigint, detalle text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare cuenta uuid; demo boolean;
begin
  select es_demo into demo from public.comercios
    where id = comercio and propietario_id = propietario and clabe = destino
    for share;
  if not found then raise exception 'Destino no autorizado'; end if;
  if demo and centavos <> 1 then raise exception 'La prueba admite un centavo'; end if;
  insert into public.cuentas(comercio_id, concepto, total_centavos, es_demo)
    values (comercio, detalle, centavos, demo) returning id into cuenta;
  insert into public.solicitudes(id, cuenta_id, importe_centavos)
    values (intento, cuenta, centavos);
  return cuenta;
end $$;
commit;
