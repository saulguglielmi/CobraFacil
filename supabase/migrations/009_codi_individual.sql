begin;

-- Keep historical rows readable. Only the new server contract can create sales.
revoke execute on function public.registrar_efectivo(uuid,uuid,bigint,bigint),
  public.dividir_cuenta(uuid,uuid,text,bigint,bigint[]),
  public.reservar_parte_pey(uuid,uuid,uuid,text,bigint,uuid),
  public.reservar_solicitud_pey(uuid,uuid,uuid,text,bigint,text),
  public.confirmar_pey(uuid,text,text,text,bigint,text)
from public, anon, authenticated, service_role;

alter table public.solicitudes add column codi_v3 boolean not null default false;
alter table public.solicitudes add constraint codi_individual check (
  not codi_v3 or (parte_id is null and expira_en is not null
    and (entrega is null or (entrega ? 'imagen' and not entrega ? 'enlace'))));
create unique index codi_individual_unico on public.solicitudes(cuenta_id) where codi_v3;

create function public.iniciar_codi(intento uuid, comercio uuid, propietario uuid,
  destino text, centavos bigint, detalle text, demo boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare cuenta uuid;
begin
  if intento is null or centavos is null or centavos not between 1 and 99999999999
    or detalle is null or length(detalle)>40 or not exists (
      select from public.comercios where id=comercio and propietario_id=propietario
        and clabe=destino and es_demo=demo for share)
    then raise exception 'Solicitud no válida'; end if;
  -- The old helper inserts both rows in this transaction. A duplicate UUID
  -- rolls back the entire attempt, including the new account.
  cuenta:=public.reservar_solicitud_pey(intento,comercio,propietario,destino,centavos,detalle);
  update public.solicitudes set codi_v3=true, expira_en=now()+interval '10 minutes'
    where id=intento and cuenta_id=cuenta;
  return true;
exception when unique_violation then return false;
end $$;

create function public.resolver_codi(intento uuid, comercio uuid, resultado text,
  referencia text default null, imagen text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare s public.solicitudes%rowtype;
begin
  select sol.* into s from public.solicitudes sol join public.cuentas c on c.id=sol.cuenta_id
    where sol.id=intento and c.comercio_id=comercio and sol.codi_v3 for update of sol;
  if not found or s.estado<>'pendiente' then return false; end if;
  if resultado='emitida' and s.referencia_pey is null and nullif(referencia,'') is not null then
    update public.solicitudes set referencia_pey=referencia,
      entrega=case when imagen is not null then jsonb_build_object('imagen',imagen) end
      where id=intento;
    return true;
  end if;
  if resultado='expirada' then
    if s.referencia_pey is null or s.expira_en>now() then return false; end if;
  elsif resultado in ('cancelada','en_revision') then
    if s.referencia_pey is not null then return false; end if;
  else return false;
  end if;
  update public.solicitudes set estado=resultado, entrega=null where id=intento;
  update public.cuentas set estado=resultado where id=s.cuenta_id and estado='pendiente';
  return true;
end $$;

-- Never expose an expired or credited QR through the recovery interface.
create function public.estado_codi(negocio uuid, intento uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('id',s.id,'referencia',s.referencia_pey,'centavos',s.importe_centavos,
    'concepto',c.concepto,'estado',s.estado,'demo',c.es_demo,'liquidada',c.estado='liquidada',
    'vence',s.expira_en,'ahora',now(),'imagen',case when s.estado='pendiente' and
      s.expira_en>now() then s.entrega->>'imagen' end)
  from public.solicitudes s join public.cuentas c on c.id=s.cuenta_id
    join public.comercios m on m.id=c.comercio_id
  where s.id=intento and s.codi_v3 and c.comercio_id=negocio and m.propietario_id=auth.uid()
    and c.es_demo=m.es_demo
$$;

create function public.conciliar_codi(comercio uuid, evento_id text, referencia text,
  transaccion_id text, importe bigint, solicitud_externa text, contexto jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare s public.solicitudes%rowtype; demo boolean; resultado text;
begin
  select sol.* into s from public.solicitudes sol join public.cuentas c on c.id=sol.cuenta_id
    where sol.referencia_pey=referencia and c.comercio_id=comercio for update of sol;
  if not found then return 'desconocida'; end if;
  if s.codi_v3 then
    select es_demo into demo from public.cuentas where id=s.cuenta_id for update;
    if solicitud_externa is distinct from s.id::text
      or contexto->>'comercio' is distinct from comercio::text
      or contexto->>'moneda' is distinct from 'MXN'
      or contexto->>'entorno' is distinct from (case when demo then 'demo' else 'comercial' end)
      or s.expira_en<=now() then
      -- Preserve the event as an incident, never mark an unverified payment as paid.
      solicitud_externa:='revision';
    end if;
  end if;
  resultado:=public.confirmar_pey(comercio,evento_id,referencia,transaccion_id,importe,solicitud_externa);
  if s.codi_v3 and resultado in ('confirmado','revision') then
    update public.solicitudes set entrega=null,
      estado=case when estado='expirada' then 'en_revision' else estado end where id=s.id;
    if resultado='revision' then
      update public.cuentas set estado='en_revision' where id=s.cuenta_id and estado='expirada';
    end if;
  end if;
  return resultado;
end $$;

revoke all on function public.iniciar_codi(uuid,uuid,uuid,text,bigint,text,boolean),
  public.resolver_codi(uuid,uuid,text,text,text),
  public.conciliar_codi(uuid,text,text,text,bigint,text,jsonb),
  public.estado_codi(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.iniciar_codi(uuid,uuid,uuid,text,bigint,text,boolean),
  public.resolver_codi(uuid,uuid,text,text,text),
  public.conciliar_codi(uuid,text,text,text,bigint,text,jsonb) to service_role;
grant execute on function public.estado_codi(uuid,uuid) to authenticated;

commit;
