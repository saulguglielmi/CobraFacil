begin;

alter table public.solicitudes add column entrega jsonb;
alter table public.partes add column posicion integer;
create unique index solicitud_por_parte on public.solicitudes(parte_id)
  where parte_id is not null and estado <> 'cancelada';

create function public.dividir_cuenta(
  intento uuid, comercio uuid, detalle text, total bigint, importes bigint[]
) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select from public.comercios
      where id=comercio and propietario_id=auth.uid() and not es_demo)
    then raise exception 'Comercio no autorizado' using errcode='42501'; end if;
  if total is null or total not between 2 and 99999999999 or length(detalle)>40
    or importes is null or cardinality(importes) not between 2 and 100
    or exists(select from unnest(importes) i where i is null or i<1)
    or (select sum(i) from unnest(importes) i)<>total
    then raise exception 'Importes inválidos' using errcode='22023'; end if;

  insert into public.cuentas(id,comercio_id,concepto,total_centavos,es_demo)
    values(intento,comercio,coalesce(nullif(btrim(detalle),''),'Cuenta dividida'),total,false)
    on conflict(id) do nothing;
  if not found then
    if exists(select from public.cuentas where id=intento and comercio_id=comercio and total_centavos=total)
      and (select array_agg(importe_centavos order by posicion) from public.partes where cuenta_id=intento)=importes
      then return intento; end if;
    raise exception 'Conflicto de cuenta';
  end if;
  insert into public.partes(cuenta_id,etiqueta,importe_centavos,posicion)
    select intento,'Persona '||n,monto,n from unnest(importes) with ordinality as t(monto,n);
  return intento;
end $$;
revoke all on function public.dividir_cuenta(uuid,uuid,text,bigint,bigint[]) from public,anon;
grant execute on function public.dividir_cuenta(uuid,uuid,text,bigint,bigint[]) to authenticated;

create function public.reservar_parte_pey(
  intento uuid, comercio uuid, propietario uuid, destino text, centavos bigint, parte uuid
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare cuenta uuid;
begin
  select c.id into cuenta from public.partes p
    join public.cuentas c on c.id=p.cuenta_id
    join public.comercios m on m.id=c.comercio_id
    where p.id=parte and p.importe_centavos=centavos and m.id=comercio and m.propietario_id=propietario
    and m.clabe=destino and not m.es_demo and not c.es_demo and c.estado in ('pendiente','pago_parcial')
    for update of c;
  if not found then raise exception 'Parte no disponible' using errcode='22023'; end if;
  insert into public.solicitudes(id,cuenta_id,parte_id,importe_centavos)
    values(intento,cuenta,parte,centavos);
  return cuenta;
end $$;
revoke all on function public.reservar_parte_pey(uuid,uuid,uuid,text,bigint,uuid) from public,anon,authenticated;
grant execute on function public.reservar_parte_pey(uuid,uuid,uuid,text,bigint,uuid) to service_role;

create or replace function public.confirmar_pey(
  comercio uuid, evento_id text, referencia text, transaccion_id text,
  importe bigint, solicitud_externa text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  s public.solicitudes%rowtype;
  c public.cuentas%rowtype;
  exacto boolean;
  abonado bigint;
begin
  if importe is null or importe <= 0 or nullif(btrim(evento_id),'') is null
    or nullif(btrim(transaccion_id),'') is null or nullif(btrim(referencia),'') is null
    then raise exception 'Evento incompleto'; end if;

  select sol.* into s from public.solicitudes sol
    join public.cuentas cuenta on cuenta.id=sol.cuenta_id
    where sol.referencia_pey=referencia and cuenta.comercio_id=comercio
    for update of sol;
  if not found then return 'desconocida'; end if;
  select * into strict c from public.cuentas where id=s.cuenta_id for update;

  select coalesce(sum(importe_centavos),0) into abonado
    from public.pagos where cuenta_id=c.id and incidencia is null;
  exacto := s.estado='pendiente' and s.importe_centavos=importe
    and (solicitud_externa is null or solicitud_externa=s.id::text)
    and (
      (s.parte_id is null and c.estado='pendiente' and c.total_centavos=importe and abonado=0)
      or (s.parte_id is not null and c.estado in ('pendiente','pago_parcial')
        and abonado+importe<=c.total_centavos
        and exists(select from public.partes where id=s.parte_id and cuenta_id=c.id and importe_centavos=importe)
        and not exists(select from public.solicitudes where parte_id=s.parte_id and estado='confirmada'))
    );
  insert into public.eventos_pey(comercio_id,evento,transaccion,solicitud_id,centavos,resultado)
    values(comercio,evento_id,transaccion_id,s.id,importe,
      case when exacto then 'confirmado' else 'revision' end)
    on conflict do nothing;
  if not found then return 'duplicado'; end if;

  if not exacto then
    if s.estado='pendiente' and c.estado in ('pendiente','pago_parcial') then
      update public.solicitudes set estado='en_revision' where id=s.id;
      update public.cuentas set estado='en_revision' where id=c.id;
    end if;
    return 'revision';
  end if;

  insert into public.pagos(cuenta_id,solicitud_id,metodo,importe_centavos,transaccion_pey,webhook_validado_en)
    values(c.id,s.id,'codi',importe,transaccion_id,now());
  update public.solicitudes set estado='confirmada' where id=s.id;
  update public.cuentas set estado=case when abonado+importe=c.total_centavos then 'liquidada' else 'pago_parcial' end where id=c.id;
  return 'confirmado';
end $$;

commit;
