begin;

alter table public.cuentas add column modo_division text check (modo_division in ('equitativo','porcentaje'));
alter table public.partes add column puntos_base integer check (puntos_base between 1 and 9999);
alter table public.solicitudes drop constraint codi_individual;
alter table public.solicitudes add constraint codi_entrega check (
  not codi_v3 or (expira_en is not null and
  (entrega is null or (entrega ? 'imagen' and not entrega ? 'enlace'))));
drop index public.codi_individual_unico;
create unique index codi_individual_unico on public.solicitudes(cuenta_id)
  where codi_v3 and parte_id is null;

create function public.reparto_codi(total bigint, personas integer, puntos integer[])
returns bigint[] language plpgsql immutable set search_path='' as $$
declare resultado bigint[];
begin
  if total is null or total not between 1 and 99999999999 or personas is null
    or personas not between 2 and 15 or total<personas then
    raise exception 'Reparto no cobrable' using errcode='22023';
  end if;
  if puntos is null then
    select array_agg(total/personas + (n<=total%personas)::integer order by n)
      into resultado from generate_series(1,personas) n;
  else
    if array_ndims(puntos) is distinct from 1 or array_lower(puntos,1)<>1
      or cardinality(puntos)<>personas or exists(
        select from unnest(puntos) p where p is null or p not between 1 and 9999)
      or (select sum(p) from unnest(puntos) p)<>10000 then
      raise exception 'Porcentajes inválidos' using errcode='22023';
    end if;
    with base as (
      select n, total*p/10000 as monto, total*p%10000 as residuo
      from unnest(puntos) with ordinality as t(p,n)
    ), orden as (
      select *,row_number() over(order by residuo desc,n) as turno,
        total-sum(monto) over() as extra from base
    )
    select array_agg(monto+(turno<=extra)::integer order by n) into resultado from orden;
  end if;
  if 0=any(resultado) then raise exception 'Parte en cero' using errcode='22023'; end if;
  return resultado;
end $$;

create function public.dividir_codi(intento uuid, comercio uuid, detalle text, total bigint,
  personas integer, puntos integer[])
returns uuid language plpgsql security definer set search_path='' as $$
declare importes bigint[]; modo text:=case when puntos is null then 'equitativo' else 'porcentaje' end;
begin
  if intento is null or auth.uid() is null or not exists(
    select from public.comercios where id=comercio and propietario_id=auth.uid() and not es_demo for share)
    then raise exception 'Acceso denegado' using errcode='42501'; end if;
  if length(detalle)>40 then raise exception 'Concepto demasiado largo' using errcode='22023'; end if;
  importes:=public.reparto_codi(total,personas,puntos);
  insert into public.cuentas(id,comercio_id,concepto,total_centavos,es_demo,modo_division)
    values(intento,comercio,coalesce(nullif(btrim(detalle),''),'Cuenta dividida'),total,false,modo)
    on conflict(id) do nothing;
  if not found then
    if exists(select from public.cuentas c where c.id=intento and c.comercio_id=comercio
      and c.modo_division=modo and c.total_centavos=total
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
create function public.iniciar_parte_codi(intento uuid, comercio uuid, propietario uuid,
  destino text, centavos bigint, detalle text, demo boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare cuenta uuid;
begin
  select c.id into cuenta from public.cuentas c join public.partes p on p.cuenta_id=c.id
    join public.comercios m on m.id=c.comercio_id where p.id=intento
    and c.modo_division is not null and m.id=comercio and m.propietario_id=propietario
    and m.clabe=destino and not demo and not m.es_demo and not c.es_demo
    and c.estado in ('pendiente','pago_parcial') and p.importe_centavos=centavos
    and p.etiqueta=detalle for update of c;
  if not found or public.saldo_parte(intento)<>centavos then
    raise exception 'Parte no disponible' using errcode='22023'; end if;
  insert into public.solicitudes(id,cuenta_id,parte_id,importe_centavos,codi_v3,expira_en)
    values(intento,cuenta,intento,centavos,true,now()+interval '10 minutes')
    on conflict do nothing;
  return found;
end $$;

revoke all on function public.reparto_codi(bigint,integer,integer[]),
  public.dividir_codi(uuid,uuid,text,bigint,integer,integer[]),
  public.iniciar_parte_codi(uuid,uuid,uuid,text,bigint,text,boolean)
from public,anon,authenticated,service_role;
grant execute on function public.dividir_codi(uuid,uuid,text,bigint,integer,integer[]) to authenticated;
grant execute on function public.iniciar_parte_codi(uuid,uuid,uuid,text,bigint,text,boolean) to service_role;

create or replace function public.resolver_codi(intento uuid, comercio uuid, resultado text,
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
  if s.parte_id is null then
    update public.cuentas set estado=resultado where id=s.cuenta_id and estado='pendiente';
  elsif resultado='en_revision' then
    update public.cuentas set estado='en_revision' where id=s.cuenta_id and estado in ('pendiente','pago_parcial');
  end if;
  return true;
end $$;

-- Never expose an expired or credited QR through the recovery interface.
create or replace function public.estado_codi(negocio uuid, intento uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('id',s.id,'referencia',s.referencia_pey,'centavos',s.importe_centavos,
    'concepto',coalesce(p.etiqueta,c.concepto),'parte',s.parte_id,
    'saldo',c.total_centavos-(select coalesce(sum(importe_centavos),0) from public.pagos where cuenta_id=c.id and incidencia is null),'estado',s.estado,'demo',c.es_demo,'liquidada',c.estado='liquidada',
    'vence',s.expira_en,'ahora',now(),'imagen',case when s.estado='pendiente' and
      s.expira_en>now() then s.entrega->>'imagen' end)
  from public.solicitudes s join public.cuentas c on c.id=s.cuenta_id
    left join public.partes p on p.id=s.parte_id
    join public.comercios m on m.id=c.comercio_id
  where s.id=intento and s.codi_v3 and c.comercio_id=negocio and m.propietario_id=auth.uid()
    and c.es_demo=m.es_demo
$$;

commit;
