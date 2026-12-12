begin;
do $$
declare
  usuario uuid := gen_random_uuid(); ajeno uuid := gen_random_uuid();
  negocio uuid; cuenta uuid:=gen_random_uuid(); p record; intento uuid;
  importes bigint[]:=array[3334,3333,3333]::bigint[];
begin
  insert into auth.users(id) values(usuario),(ajeno);
  insert into public.comercios(propietario_id,nombre,clabe) values(usuario,'División','032180000118359719') returning id into negocio;
  perform set_config('request.jwt.claim.sub',ajeno::text,true);
  set local role authenticated;
  begin
    perform public.dividir_cuenta(cuenta,negocio,'Test',10000,importes);
    raise exception 'Comercio ajeno';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',usuario::text,true);
  begin
    perform public.dividir_cuenta(cuenta,negocio,'Test',9999,importes);
    raise exception 'Total erróneo';
  exception when invalid_parameter_value then null; end;
  perform public.dividir_cuenta(cuenta,negocio,'Test',10000,importes);
  perform public.dividir_cuenta(cuenta,negocio,'Test',10000,importes);
  if (select count(*) from public.partes where cuenta_id=cuenta)<>3 then raise exception 'Partes duplicadas'; end if;
  perform set_config('request.jwt.claim.sub',ajeno::text,true);
  if exists(select from public.partes where cuenta_id=cuenta) then raise exception 'Lectura ajena'; end if;
  reset role;
  set local role service_role;
  for p in select * from public.partes where cuenta_id=cuenta order by posicion loop
    intento:=gen_random_uuid();
    begin
      perform public.reservar_parte_pey(intento,negocio,usuario,'032180000118359719',p.importe_centavos+1,p.id);
      raise exception 'Exceso de monto';
    exception when invalid_parameter_value then null; end;
    perform public.reservar_parte_pey(intento,negocio,usuario,'032180000118359719',p.importe_centavos,p.id);
    begin
      perform public.reservar_parte_pey(gen_random_uuid(),negocio,usuario,'032180000118359719',p.importe_centavos,p.id);
      raise exception 'Solicitud duplicada';
    exception when unique_violation then null; end;
    update public.solicitudes set referencia_pey=intento::text where id=intento;
    if public.confirmar_pey(negocio,intento::text,intento::text,intento::text,p.importe_centavos,null)<>'confirmado'
      then raise exception 'Confirmación fallida'; end if;
    if public.confirmar_pey(negocio,intento::text,intento::text,intento::text,p.importe_centavos,null)<>'duplicado'
      then raise exception 'Duplicado'; end if;
    if not exists(select from public.cuentas where id=cuenta and estado=case when p.posicion=3 then 'liquidada' else 'pago_parcial' end)
      then raise exception 'Estado incorrecto'; end if;
  end loop;
  if (select sum(importe_centavos) from public.pagos where cuenta_id=cuenta)<>10000 then raise exception 'Saldo incorrecto'; end if;
  reset role;
end $$;
rollback;
