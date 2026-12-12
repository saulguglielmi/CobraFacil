begin;
do $$
declare
  u uuid:=gen_random_uuid(); otro uuid:=gen_random_uuid();
  tienda uuid:=gen_random_uuid(); demo uuid:=gen_random_uuid();
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  d uuid:=gen_random_uuid(); e uuid:=gen_random_uuid(); sol uuid:=gen_random_uuid();
  dia date:='2025-06-03'; inicio timestamptz:=dia::timestamp at time zone 'America/Mexico_City';
  r jsonb;
begin
  insert into auth.users(id) values(u),(otro);
  insert into public.comercios(id,propietario_id,nombre,clabe,es_demo)
    values (tienda,u,'Tienda',null,false),(demo,u,'Demo','012180015826225713',true);
  insert into public.cuentas(id,comercio_id,concepto,total_centavos,es_demo,estado,creada_en) values
    (a,tienda,'Pedido 21',15000,false,'liquidada',inicio-interval '2 days'),
    (b,tienda,'Pedido 22',15000,false,'pendiente',inicio),
    (c,tienda,'Anticipo',80000,false,'pago_parcial',inicio-interval '4 days'),
    (d,tienda,'Cancelada',50000,false,'cancelada',inicio),
    (e,demo,'Prueba',1,true,'liquidada',inicio);
  insert into public.solicitudes(id,cuenta_id,importe_centavos,estado,referencia_pey)
    values(sol,a,10000,'confirmada',sol::text);
  insert into public.pagos(cuenta_id,solicitud_id,metodo,importe_centavos,transaccion_pey,webhook_validado_en,registrado_en)
    values(a,sol,'codi',10000,'tx-'||sol,inicio,inicio);
  insert into public.pagos(cuenta_id,metodo,importe_centavos,registrado_en) values
    (a,'efectivo',5000,inicio-interval '1 second'),
    (c,'efectivo',20000,inicio+interval '23 hours 59 minutes 59 seconds'),
    (c,'efectivo',5000,inicio+interval '24 hours'),
    (e,'efectivo',1,inicio);
  insert into public.pagos(cuenta_id,metodo,importe_centavos,registrado_en,incidencia)
    values(b,'efectivo',10,inicio,'Revisar');
  perform set_config('request.jwt.claim.sub',otro::text,true);
  set local role authenticated;
  begin
    perform public.historial_comercial(tienda,dia);
    raise exception 'Acceso cruzado';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  r:=public.historial_comercial(tienda,dia);
  if (r->>'efectivo')::int<>20000 or (r->>'codi')::int<>10000 or (r->>'pagos')::int<>2
    or (r->>'liquidadas')::int<>1 or (r->>'abiertas')::int<>2 or (r->>'por_cobrar')::int<>70000
    or (r->>'cantidad')::int<>4 then raise exception 'Totales incorrectos %',r; end if;
  r:=public.historial_comercial(tienda,dia,'dia','efectivo');
  if (r->>'cantidad')::int<>1 or r#>>'{cuentas,0,id}'<>c::text or (r->>'codi')::int<>10000
    then raise exception 'Filtro por método modifica el corte'; end if;
  r:=public.historial_comercial(tienda,dia,'todas','todos','TX-'||sol);
  if r#>>'{cuentas,0,id}'<>a::text or (r#>>'{cuentas,0,recibido}')::int<>15000
    then raise exception 'Búsqueda por transacción'; end if;
  r:=public.historial_comercial(tienda,dia,'abiertas','pendiente','pedido');
  if (r->>'cantidad')::int<>1 or r#>>'{cuentas,0,id}'<>b::text then raise exception 'Pedidos del mismo importe'; end if;
  r:=public.historial_comercial(demo,dia);
  if not (r->>'demo')::boolean or (r->>'efectivo')::int<>1 then raise exception 'Mezcla de demo y ventas'; end if;
  r:=public.historial_comercial(tienda,dia-10);
  if (r->>'pagos')::int<>0 or r->'cuentas'<>'[]'::jsonb then raise exception 'Día sin ventas'; end if;
  reset role;
  insert into public.cuentas(comercio_id,total_centavos,es_demo,creada_en)
    select tienda,100,false,inicio from generate_series(1,20);
  set local role authenticated;
  r:=public.historial_comercial(tienda,dia,'dia','todos','',1);
  if jsonb_array_length(r->'cuentas')<>4 or (r->>'cantidad')::int<>24 then raise exception 'Paginación'; end if;
  reset role;
end $$;
rollback;
