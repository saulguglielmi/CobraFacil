begin;

create index pagos_cuenta_registro on public.pagos(cuenta_id, registrado_en desc);

-- Los cobros pertenecen a la jornada en que se registraron. Los saldos son actuales.
create function public.historial_comercial(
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
    vista not in ('dia','abiertas','todas') or
    filtro not in ('todos','efectivo','codi','liquidada','pago_parcial','pendiente','en_revision','cancelada','expirada')
    then raise exception 'Consulta inválida' using errcode='22023'; end if;

  with cuentas as (
    select id, concepto, creada_en, total_centavos, estado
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
      'retomable',a.abierta and exists(select from public.partes where cuenta_id=a.id),
      'pagos',coalesce((select jsonb_agg(jsonb_build_object(
        'id',m.id,'fecha',to_char(m.registrado_en at time zone zona,'DD/MM/YYYY HH24:MI'),
        'metodo',m.metodo,'importe',m.importe_centavos,'valido',m.valido,
        'referencia',m.transaccion_pey,'solicitud',m.solicitud_id
      ) order by m.registrado_en desc,m.id) from movimientos m where m.cuenta_id=a.id),'[]'::jsonb),
      'solicitudes',coalesce((select jsonb_agg(jsonb_build_object(
        'id',s.id,'estado',s.estado,'importe',s.importe_centavos,'referencia',s.referencia_pey
      ) order by s.creada_en desc) from public.solicitudes s where s.cuenta_id=a.id),'[]'::jsonb)
    ) order by a.orden desc,a.id) from pagina_actual a),'[]'::jsonb)
  ) into resultado from base;
  return resultado;
end $$;

revoke all on function public.historial_comercial(uuid,date,text,text,text,integer) from public,anon;
grant execute on function public.historial_comercial(uuid,date,text,text,text,integer) to authenticated;

commit;
