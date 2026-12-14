-- Solo en una base desechable con 001 a 008. Ejecutar con psql desde la raiz.
\set ON_ERROR_STOP on
begin;
select gen_random_uuid() as usuario, gen_random_uuid() as tienda,
       gen_random_uuid() as venta, gen_random_uuid() as solicitud \gset
insert into auth.users(id) values (:'usuario');
insert into public.comercios(id,propietario_id,nombre) values (:'tienda',:'usuario','Prueba');
insert into public.cuentas(id,comercio_id,total_centavos,estado,es_demo,concepto)
values (:'venta',:'tienda',15000,'liquidada',false,'Mixta');
insert into public.solicitudes(id,cuenta_id,importe_centavos,estado,referencia_pey)
values (:'solicitud',:'venta',10000,'confirmada',:'solicitud');
insert into public.pagos(cuenta_id,solicitud_id,metodo,importe_centavos,transaccion_pey,webhook_validado_en)
values (:'venta',:'solicitud','codi',10000,:'solicitud',now());
insert into public.pagos(cuenta_id,metodo,importe_centavos) values (:'venta','efectivo',5000);
create temp view movimientos as
select c.id,c.total_centavos,c.estado,p.metodo,p.importe_centavos,p.transaccion_pey,s.referencia_pey
from public.cuentas c join public.pagos p on p.cuenta_id=c.id
left join public.solicitudes s on s.id=p.solicitud_id where c.id=:'venta';
create temp table antes as select * from movimientos;
commit;
\i supabase/migrations/009_codi_individual.sql
\i supabase/migrations/010_division_codi.sql
\i supabase/migrations/011_seguimiento.sql
do $$
begin
  if (select count(*) from antes)<>2 or exists (
    (table antes except all table movimientos) union all (table movimientos except all table antes)
  ) then raise exception 'Cambio en venta mixta'; end if;
end $$;
