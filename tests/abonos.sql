begin;
do $$
declare
  u uuid:=gen_random_uuid(); otro uuid:=gen_random_uuid(); negocio uuid; cuenta uuid:=gen_random_uuid();
  parte uuid; efectivo uuid:=gen_random_uuid(); qr uuid:=gen_random_uuid(); segundo uuid:=gen_random_uuid();
begin
  insert into auth.users(id) values(u),(otro);
  insert into public.comercios(propietario_id,nombre,clabe) values(u,'Mixto','032180000118359719') returning id into negocio;
  perform set_config('request.jwt.claim.sub',u::text,true);
  set local role authenticated;
  perform public.dividir_cuenta(cuenta,negocio,'Abonos',80000,array[80000]::bigint[]);
  select id into strict parte from public.partes where cuenta_id=cuenta;
  perform set_config('request.jwt.claim.sub',otro::text,true);
  begin
    perform public.registrar_efectivo(efectivo,parte,20000,80000);
    raise exception 'Efectivo en cuenta ajena';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform public.registrar_efectivo(efectivo,parte,20000,80000);
  perform public.registrar_efectivo(efectivo,parte,20000,80000);
  if (select count(*) from public.pagos where cuenta_id=cuenta)<>1 then raise exception 'Duplicado'; end if;
  begin
    perform public.registrar_efectivo(gen_random_uuid(),parte,20000,80000);
    raise exception 'Saldo viejo aceptado';
  exception when invalid_parameter_value then null; end;

  reset role;
  set local role service_role;
  begin
    perform public.reservar_parte_pey(qr,negocio,u,'032180000118359719',60001,parte);
    raise exception 'Exceso digital';
  exception when invalid_parameter_value then null; end;
  perform public.reservar_parte_pey(qr,negocio,u,'032180000118359719',25000,parte);
  update public.solicitudes set referencia_pey=qr::text where id=qr;
  if public.saldo_parte(parte)<>60000 then raise exception 'QR sin pagar acreditado'; end if;
  reset role;
  set local role authenticated;
  begin
    perform public.registrar_efectivo(gen_random_uuid(),parte,35001,60000);
    raise exception 'Saldo reservado gastado';
  exception when invalid_parameter_value then null; end;
  perform public.registrar_efectivo(gen_random_uuid(),parte,5000,60000);
  reset role;
  set local role service_role;
  if public.confirmar_pey(negocio,qr::text,qr::text,qr::text,25000,null)<>'confirmado'
    then raise exception 'CoDi parcial falló'; end if;
  if public.saldo_parte(parte)<>30000 or (select estado from public.cuentas where id=cuenta)<>'pago_parcial'
    then raise exception 'Saldo parcial incorrecto'; end if;
  perform public.reservar_parte_pey(segundo,negocio,u,'032180000118359719',30000,parte);
  update public.solicitudes set referencia_pey=segundo::text where id=segundo;
  perform public.confirmar_pey(negocio,segundo::text,segundo::text,segundo::text,30000,null);
  if public.saldo_parte(parte)<>0 or (select estado from public.cuentas where id=cuenta)<>'liquidada'
    then raise exception 'Liquidación incorrecta'; end if;
  reset role;
  set local role authenticated;
  begin
    perform public.registrar_efectivo(gen_random_uuid(),parte,1,0);
    raise exception 'Cuenta liquidada editable';
  exception when invalid_parameter_value then null; end;
  reset role;
end $$;
rollback;
