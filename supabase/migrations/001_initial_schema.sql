begin;

-- Importes en centavos de MXN. Las operaciones financieras se escriben en servidor.
create table public.comercios (
  id uuid primary key default gen_random_uuid(),
  propietario_id uuid not null references auth.users(id),
  nombre text not null check (btrim(nombre) <> ''),
  giro text,
  clabe text check (clabe ~ '^[0-9]{18}$'),
  creado_en timestamptz not null default now()
);
create index comercios_propietario on public.comercios(propietario_id);

create table public.cuentas (
  id uuid primary key default gen_random_uuid(),
  comercio_id uuid not null references public.comercios(id),
  concepto text,
  total_centavos bigint not null check (total_centavos > 0),
  es_demo boolean not null,
  estado text not null default 'pendiente' check
    (estado in ('pendiente','pago_parcial','liquidada','cancelada','expirada','en_revision')),
  creada_en timestamptz not null default now()
);
create index cuentas_comercio_fecha on public.cuentas(comercio_id, creada_en desc);

create table public.partes (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id),
  etiqueta text,
  importe_centavos bigint not null check (importe_centavos > 0),
  unique (cuenta_id, id)
);

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id),
  parte_id uuid,
  foreign key (cuenta_id, parte_id) references public.partes(cuenta_id, id),
  importe_centavos bigint not null check (importe_centavos > 0),
  referencia_pey text unique,
  estado text not null default 'pendiente' check
    (estado in ('pendiente','confirmada','expirada','cancelada','en_revision')),
  creada_en timestamptz not null default now(),
  expira_en timestamptz,
  unique (cuenta_id, id)
);

-- Un QR genera una solicitud. El registro digital requiere una transacción
-- identificable y la validación del webhook por el backend.
create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id),
  solicitud_id uuid,
  foreign key (cuenta_id, solicitud_id) references public.solicitudes(cuenta_id, id),
  parte_efectivo_id uuid,
  foreign key (cuenta_id, parte_efectivo_id) references public.partes(cuenta_id, id),
  metodo text not null check (metodo in ('codi','efectivo')),
  importe_centavos bigint not null check (importe_centavos > 0),
  transaccion_pey text unique,
  webhook_validado_en timestamptz,
  registrado_en timestamptz not null default now(),
  incidencia text,
  check (
    (metodo = 'codi' and solicitud_id is not null and parte_efectivo_id is null
      and nullif(btrim(transaccion_pey),'') is not null and webhook_validado_en is not null)
    or (metodo = 'efectivo' and solicitud_id is null and transaccion_pey is null
      and webhook_validado_en is null)
  )
);
create index pagos_cuenta_fecha on public.pagos(cuenta_id, registrado_en);

alter table public.comercios enable row level security;
alter table public.cuentas enable row level security;
alter table public.partes enable row level security;
alter table public.solicitudes enable row level security;
alter table public.pagos enable row level security;

revoke all on public.comercios, public.cuentas, public.partes, public.solicitudes, public.pagos
  from public, anon, authenticated, service_role;
grant select on public.comercios, public.cuentas, public.partes, public.solicitudes, public.pagos
  to authenticated, service_role;
grant insert, update on public.comercios, public.cuentas, public.partes, public.solicitudes to service_role;
grant insert on public.pagos to service_role;

create policy comercio_propio on public.comercios for select to authenticated
  using (propietario_id = (select auth.uid()));
-- Las consultas a la tabla superior heredan su filtro RLS.
create policy cuentas_propias on public.cuentas for select to authenticated
  using (exists (select 1 from public.comercios c where c.id = comercio_id));
create policy partes_propias on public.partes for select to authenticated
  using (exists (select 1 from public.cuentas c where c.id = cuenta_id));
create policy solicitudes_propias on public.solicitudes for select to authenticated
  using (exists (select 1 from public.cuentas c where c.id = cuenta_id));
create policy pagos_propios on public.pagos for select to authenticated
  using (exists (select 1 from public.cuentas c where c.id = cuenta_id));

alter publication supabase_realtime add table public.cuentas, public.solicitudes, public.pagos;
commit;
