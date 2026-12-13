begin;
do $$
declare
  u uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); m uuid; c uuid;
  destino text:='032180000118359719'; p uuid; ctx jsonb; a integer[]; i int; j int; amount int;
begin
  if public.reparto_codi(2000,2,array[7500,2500])<>array[1500,500]::bigint[]
    or public.reparto_codi(10000,3,null)<>array[3334,3333,3333]::bigint[]
    or public.reparto_codi(1001,2,array[5000,5000])<>array[501,500]::bigint[]
    or public.reparto_codi(1001,3,array[2500,2500,5000])<>array[250,250,501]::bigint[]
    or public.reparto_codi(10000,3,array[3333,3333,3334])<>array[3333,3333,3334]::bigint[]
    or cardinality(public.reparto_codi(99999999999,15,array_fill(666,array[14])||676))<>15
    then raise exception 'Redondeo'; end if;
  insert into auth.users(id) values(u),(other_id);
  insert into public.comercios(propietario_id,nombre,clabe) values(u,'Tienda',destino) returning id into m;
  ctx:=jsonb_build_object('entorno','comercial','moneda','MXN','comercio',m);
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',other_id::text,true);
  begin
    perform public.dividir_codi(gen_random_uuid(),m,'Test',2000,2,null);
    raise exception 'Acceso cruzado';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  begin
    perform public.dividir_codi(gen_random_uuid(),m,'Exceso',2000,16,array_fill(625,array[16]));
    raise exception 'Aceptó 16 participantes';
  exception when invalid_parameter_value then null; end;
  foreach a slice 1 in array array[[5000,4999],[5000,5001],[0,10000],[-1,10001],[null,10000],[1,9999]] loop
    begin
      perform public.dividir_codi(gen_random_uuid(),m,'Test',10,2,a);
      raise exception 'Reparto inválido aceptado';
    exception when invalid_parameter_value then null; end;
  end loop;
  begin
    perform public.dividir_codi(gen_random_uuid(),m,'Test',1,2,null);
    raise exception 'Un centavo dividido';
  exception when invalid_parameter_value then null; end;
  if exists(select from public.cuentas where comercio_id=m) then raise exception 'Escritura parcial'; end if;
  for i in 1..2 loop
    c:=gen_random_uuid();
    perform public.dividir_codi(c,m,'Test',2000,2,array[7500,2500]);
    perform public.dividir_codi(c,m,'Test',2000,2,array[7500,2500]);
    if exists(select from public.solicitudes where cuenta_id=c) then raise exception 'Cobro anticipado'; end if;
    for j in 1..2 loop
      select id,importe_centavos into strict p,amount from public.partes where cuenta_id=c
        and posicion=case when i=1 then j else 3-j end;
      reset role;
      set local role service_role;
      begin
        perform public.iniciar_parte_codi(p,m,u,destino,amount-1,'Persona '||case when amount=1500 then 1 else 2 end,false);
        raise exception 'Importe libre';
      exception when invalid_parameter_value then null; end;
      if not public.iniciar_parte_codi(p,m,u,destino,amount,'Persona '||case when amount=1500 then 1 else 2 end,false)
        or public.iniciar_parte_codi(p,m,u,destino,amount,'Persona '||case when amount=1500 then 1 else 2 end,false)
        then raise exception 'Reserva duplicada'; end if;
      perform public.resolver_codi(p,m,'emitida',p::text,'fixture');
      if public.conciliar_codi(m,p::text,p::text,p::text,amount,p::text,ctx)<>'confirmado' then raise exception 'Pago'; end if;
      begin
        perform public.iniciar_parte_codi(p,m,u,destino,amount,'Persona '||case when amount=1500 then 1 else 2 end,false);
        raise exception 'Recobro';
      exception when invalid_parameter_value then null; end;
      reset role;
      set local role authenticated;
      if (public.estado_codi(m,p)->>'saldo')::int is distinct from (case when j=1 then 2000-amount else 0 end)
        or not exists(select from public.cuentas where id=c and estado=case when j=1 then 'pago_parcial' else 'liquidada' end)
        then raise exception 'Saldo'; end if;
      begin
        perform public.dividir_codi(c,m,'Test',2000,2,null);
        raise exception 'Redistribución';
      exception when invalid_parameter_value then null; end;
    end loop;
  end loop;
end $$;
rollback;
