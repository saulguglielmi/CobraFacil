begin;

alter table public.cuentas add column cerrada_en timestamptz;
alter table public.cuentas drop constraint cuentas_estado_check;
alter table public.cuentas add constraint cuentas_estado_check check
  (estado in ('pendiente','pago_parcial','liquidada','cancelada','expirada','en_revision','abandonada','cerrada'));

-- The expected balance guards against a payment arriving while the dialog is open.
create function public.cerrar_seguimiento(negocio uuid, cuenta uuid, recibido bigint)
returns text language plpgsql security definer set search_path='' as $$
declare c public.cuentas%rowtype; abonado bigint; destino text;
begin
  select x.* into c from public.cuentas x join public.comercios m on m.id=x.comercio_id
    where x.id=cuenta and m.id=negocio and m.propietario_id=auth.uid() and x.es_demo=m.es_demo
    for update of x;
  if not found then raise exception 'Acceso denegado' using errcode='42501'; end if;
  if c.cerrada_en is not null then return c.estado; end if;
  if c.estado not in ('pendiente','pago_parcial','expirada')
    or exists(select from public.solicitudes where cuenta_id=cuenta and estado in ('pendiente','en_revision'))
    or exists(select from public.pagos where cuenta_id=cuenta and incidencia is not null)
    then raise exception 'Requiere conciliación' using errcode='22023'; end if;
  select coalesce(sum(importe_centavos),0) into abonado from public.pagos where cuenta_id=cuenta;
  if recibido is distinct from abonado or abonado>=c.total_centavos then
    raise exception 'Saldo actualizado' using errcode='22023'; end if;
  destino:=case when abonado=0 then 'abandonada' else 'cerrada' end;
  update public.cuentas set cerrada_en=now(),estado=destino where id=cuenta;
  return destino;
end $$;
revoke all on function public.cerrar_seguimiento(uuid,uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function public.cerrar_seguimiento(uuid,uuid,bigint) to authenticated;

create or replace function public.conciliar_codi(comercio uuid, evento_id text, referencia text,
  transaccion_id text, importe bigint, solicitud_externa text, contexto jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare s public.solicitudes%rowtype; demo boolean; resultado text; tardio boolean:=false;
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
      then
      -- Preserve the event as an incident, never mark an unverified payment as paid.
      solicitud_externa:='revision';
    elsif s.expira_en<=now() or s.estado='expirada' then
      tardio:=s.estado in ('pendiente','expirada') and importe=s.importe_centavos;
      solicitud_externa:='revision';
    end if;
  end if;
  resultado:=public.confirmar_pey(comercio,evento_id,referencia,transaccion_id,importe,solicitud_externa);
  if s.codi_v3 and resultado in ('confirmado','revision') then
    update public.solicitudes set entrega=null,
      estado=case when estado='expirada' then 'en_revision' else estado end where id=s.id;
    if resultado='revision' then
      -- The event and transaction have passed signature, metadata and uniqueness checks.
      -- An exact late payment reduces the outstanding balance but still needs review.
      if tardio and not exists(select from public.pagos where solicitud_id=s.id)
        and (s.parte_id is null or public.saldo_parte(s.parte_id)>=importe)
        and importe<=(select total_centavos from public.cuentas where id=s.cuenta_id)
           -(select coalesce(sum(importe_centavos),0) from public.pagos where cuenta_id=s.cuenta_id and incidencia is null)
      then
        insert into public.pagos(cuenta_id,solicitud_id,metodo,importe_centavos,transaccion_pey,webhook_validado_en)
          values(s.cuenta_id,s.id,'codi',importe,transaccion_id,now());
      end if;
      update public.cuentas set estado='en_revision' where id=s.cuenta_id and estado<>'liquidada';
    end if;
  end if;
  return resultado;
end $$;

create or replace function public.historial_comercial(
  negocio uuid, fecha date default null, vista text default 'dia',
  filtro text default 'todos', buscar text default '', pagina integer default 0
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  zona constant text := 'America/Mexico_City';
  hoy date := (now() at time zone zona)::date;
  dia date := coalesce(fecha,hoy);
  inicio timestamptz := dia::timestamp at time zone zona;
  fin timestamptz := (dia+1)::timestamp at time zone zona;
  demo boolean;
  termino text := lower(btrim(coalesce(buscar,'')));
  resultado jsonb;
begin
  select es_demo into demo from public.comercios
    where id=negocio and propietario_id=auth.uid();
  if not found then raise exception 'Comercio no autorizado' using errcode='42501'; end if;
  if pagina is null or pagina<0 or dia>hoy or length(termino)>100 or
    vista not in ('dia','abiertas','todas','cobradas','cerradas') or
    filtro not in ('todos','efectivo','codi','liquidada','pago_parcial','pendiente','en_revision','cancelada','expirada')
    then raise exception 'Consulta inválida' using errcode='22023'; end if;

  with cuentas as (
    select id, concepto, creada_en, total_centavos, estado, cerrada_en
    from public.cuentas where comercio_id=negocio and es_demo=demo
  ), movimientos as (
    select p.id,p.cuenta_id,p.metodo,p.importe_centavos,p.registrado_en,
      p.transaccion_pey, p.solicitud_id, p.incidencia is null as valido,
      p.registrado_en>=inicio and p.registrado_en<fin as del_dia
    from public.pagos p join cuentas c on c.id=p.cuenta_id
  ), sumas as (
    select cuenta_id,
      coalesce(sum(importe_centavos) filter(where valido),0) as recibido,
      coalesce(sum(importe_centavos) filter(where valido and del_dia),0) as recibido_dia,
      coalesce(sum(importe_centavos) filter(where valido and del_dia and metodo='codi'),0) as codi_dia,
      coalesce(sum(importe_centavos) filter(where valido and del_dia and metodo='efectivo'),0) as efectivo_dia,
      count(*) filter(where valido and del_dia) as pagos_dia,
      bool_or(del_dia) as actividad,
      max(registrado_en) filter(where valido) as ultimo_pago,
      max(registrado_en) filter(where del_dia) as ultimo_dia,
      bool_or(valido and metodo='codi' and (vista<>'dia' or del_dia)) as codi,
      bool_or(valido and metodo='efectivo' and (vista<>'dia' or del_dia)) as efectivo
    from movimientos group by cuenta_id
  ), base as (
    select c.*, coalesce(s.recibido,0) as recibido, coalesce(s.recibido_dia,0) as recibido_dia,
      case when c.estado in ('cancelada','expirada') then 0
           else greatest(c.total_centavos-coalesce(s.recibido,0),0) end as pendiente,
      c.estado in ('pendiente','pago_parcial') as abierta,
      s.codi_dia,s.efectivo_dia,s.pagos_dia,s.codi,s.efectivo,s.actividad,s.ultimo_pago,
      coalesce(case when vista='dia' then s.ultimo_dia else s.ultimo_pago end,c.creada_en) as orden
    from cuentas c left join sumas s on s.cuenta_id=c.id
  ), filtradas as (
    select b.* from base b
    where (vista='todas' or (vista='abiertas' and (abierta or estado='en_revision'))
      or (vista='cobradas' and recibido>0)
      or (vista='cerradas' and (cerrada_en is not null or estado in ('cancelada','expirada')))
      or (vista='dia' and (actividad or (creada_en>=inicio and creada_en<fin))))
      and (filtro='todos' or estado=filtro or (filtro='codi' and codi) or (filtro='efectivo' and efectivo))
      and (termino='' or strpos(lower(coalesce(concepto,'')),termino)>0 or strpos(id::text,termino)>0
        or exists(select from movimientos m where m.cuenta_id=b.id and
          (strpos(m.id::text,termino)>0 or strpos(lower(m.transaccion_pey),termino)>0))
        or exists(select from public.solicitudes s where s.cuenta_id=b.id and
          (strpos(s.id::text,termino)>0 or strpos(lower(s.referencia_pey),termino)>0)))
  ), pagina_actual as (
    select * from filtradas order by orden desc,id limit 20 offset pagina::bigint*20
  )
  select jsonb_build_object(
    'fecha',dia,'hoy',hoy,'demo',demo,
    'efectivo',coalesce(sum(efectivo_dia),0),'codi',coalesce(sum(codi_dia),0),
    'pagos',coalesce(sum(pagos_dia),0),
    'liquidadas',count(*) filter(where estado='liquidada' and ultimo_pago>=inicio and ultimo_pago<fin),
    'abiertas',count(*) filter(where abierta),
    'por_cobrar',coalesce(sum(pendiente) filter(where abierta),0),
    'revision',count(*) filter(where estado='en_revision'),
    'cantidad',(select count(*) from filtradas),
    'cuentas',coalesce((select jsonb_agg(jsonb_build_object(
      'id',a.id,'concepto',coalesce(nullif(a.concepto,''),'Cobro'),'estado',a.estado,
      'total',a.total_centavos,'recibido',a.recibido,'pendiente',a.pendiente,'del_dia',a.recibido_dia,
      'apertura',to_char(a.creada_en at time zone zona,'DD/MM/YYYY HH24:MI'),
      'actividad',to_char(a.orden at time zone zona,'DD/MM/YYYY HH24:MI'),
      'cerrada',a.cerrada_en is not null,
      'cerrable',a.estado in ('pendiente','pago_parcial','expirada') and a.cerrada_en is null
        and not exists(select from public.solicitudes where cuenta_id=a.id and estado in ('pendiente','en_revision'))
        and not exists(select from public.pagos where cuenta_id=a.id and incidencia is not null),
      'retomable',a.abierta and exists(select from public.partes where cuenta_id=a.id),
      'pagos',coalesce((select jsonb_agg(jsonb_build_object(
        'id',m.id,'fecha',to_char(m.registrado_en at time zone zona,'DD/MM/YYYY HH24:MI'),
        'metodo',m.metodo,'importe',m.importe_centavos,'valido',m.valido,
        'referencia',m.transaccion_pey,'solicitud',m.solicitud_id
      ) order by m.registrado_en desc,m.id) from movimientos m where m.cuenta_id=a.id),'[]'::jsonb),
      'solicitudes',coalesce((select jsonb_agg(jsonb_build_object(
        'id',s.id,'estado',s.estado,'importe',s.importe_centavos,'referencia',s.referencia_pey,'parte',s.parte_id,'recuperable',s.codi_v3
      ) order by s.creada_en desc) from public.solicitudes s where s.cuenta_id=a.id),'[]'::jsonb)
    ) order by a.orden desc,a.id) from pagina_actual a),'[]'::jsonb)
  ) into resultado from base;
  return resultado;
end $$;

commit;
