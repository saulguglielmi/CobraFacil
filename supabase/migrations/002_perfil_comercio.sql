begin;

-- El cliente no elige al propietario ni puede transferir un comercio.
alter table public.comercios alter column propietario_id set default auth.uid();

grant insert (nombre, giro, clabe), update (nombre, giro, clabe)
  on public.comercios to authenticated;

create policy crear_comercio_propio on public.comercios
  for insert to authenticated
  with check (propietario_id = (select auth.uid()));

create policy editar_comercio_propio on public.comercios
  for update to authenticated
  using (propietario_id = (select auth.uid()))
  with check (propietario_id = (select auth.uid()));

commit;
