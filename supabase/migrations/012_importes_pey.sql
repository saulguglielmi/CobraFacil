begin;

-- El destino y el entorno siguen vinculados al perfil autorizado.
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
  insert into public.cuentas(comercio_id, concepto, total_centavos, es_demo)
    values (comercio, detalle, centavos, demo) returning id into cuenta;
  insert into public.solicitudes(id, cuenta_id, importe_centavos)
    values (intento, cuenta, centavos);
  return cuenta;
end $$;

create or replace function public.dividir_codi(intento uuid, comercio uuid, detalle text, total bigint,
  personas integer, puntos integer[])
returns uuid language plpgsql security definer set search_path='' as $$
declare prueba boolean; importes bigint[]; modo text:=case when puntos is null then 'equitativo' else 'porcentaje' end;
begin
  select es_demo into prueba from public.comercios
    where id=comercio and propietario_id=auth.uid() for share;
  if intento is null or auth.uid() is null or not found
    then raise exception 'Acceso denegado' using errcode='42501'; end if;
  if length(detalle)>40 then raise exception 'Concepto demasiado largo' using errcode='22023'; end if;
  importes:=public.reparto_codi(total,personas,puntos);
  insert into public.cuentas(id,comercio_id,concepto,total_centavos,es_demo,modo_division)
    values(intento,comercio,coalesce(nullif(btrim(detalle),''),'Cuenta dividida'),total,prueba,modo)
    on conflict(id) do nothing;
  if not found then
    if exists(select from public.cuentas c where c.id=intento and c.comercio_id=comercio
      and c.es_demo=prueba and c.modo_division=modo and c.total_centavos=total
      and c.concepto=coalesce(nullif(btrim(detalle),''),'Cuenta dividida')
      and (select array_agg(p.importe_centavos order by posicion) from public.partes p where p.cuenta_id=c.id)=importes
      and (puntos is null or (select array_agg(p.puntos_base order by posicion) from public.partes p where p.cuenta_id=c.id)=puntos))
      then return intento; end if;
    raise exception 'Conflicto de reparto' using errcode='22023';
  end if;
  insert into public.partes(cuenta_id,posicion,etiqueta,importe_centavos,puntos_base)
    select intento,n,'Persona '||n,importes[n],puntos[n] from generate_series(1,personas) n;
  return intento;
end $$;

-- Stable attempt per fixed part. The account lock serializes payments and reservations.
create or replace function public.iniciar_parte_codi(intento uuid, comercio uuid, propietario uuid,
  destino text, centavos bigint, detalle text, demo boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare cuenta uuid;
begin
  select c.id into cuenta from public.cuentas c join public.partes p on p.cuenta_id=c.id
    join public.comercios m on m.id=c.comercio_id where p.id=intento
    and c.modo_division is not null and m.id=comercio and m.propietario_id=propietario
    and m.clabe=destino and m.es_demo=demo and c.es_demo=demo
    and c.estado in ('pendiente','pago_parcial') and p.importe_centavos=centavos
    and p.etiqueta=detalle for update of c;
  if not found or public.saldo_parte(intento)<>centavos then
    raise exception 'Parte no disponible' using errcode='22023'; end if;
  insert into public.solicitudes(id,cuenta_id,parte_id,importe_centavos,codi_v3,expira_en)
    values(intento,cuenta,intento,centavos,true,now()+interval '10 minutes')
    on conflict do nothing;
  return found;
end $$;

commit;
