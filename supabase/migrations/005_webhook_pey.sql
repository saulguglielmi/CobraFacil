begin;

-- Sólo se guardan identificadores e importes. El evento incluye datos bancarios.
create table public.eventos_pey (
  comercio_id uuid not null references public.comercios(id),
  evento text not null,
  transaccion text not null,
  solicitud_id uuid not null references public.solicitudes(id),
  centavos bigint not null check (centavos > 0),
  resultado text not null check (resultado in ('confirmado','revision')),
  recibido_en timestamptz not null default now(),
  primary key (comercio_id, evento),
  unique (transaccion)
);
alter table public.eventos_pey enable row level security;
revoke all on public.eventos_pey from public, anon, authenticated, service_role;

-- El único llamador es la función que verifica la firma antes de usar service_role.
create function public.confirmar_pey(
  comercio uuid, evento_id text, referencia text, transaccion_id text,
  importe bigint, solicitud_externa text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  s public.solicitudes%rowtype;
  c public.cuentas%rowtype;
  exacto boolean;
begin
  if importe is null or importe <= 0 or nullif(btrim(evento_id),'') is null
    or nullif(btrim(transaccion_id),'') is null or nullif(btrim(referencia),'') is null
    then raise exception 'Evento incompleto'; end if;

  select sol.* into s from public.solicitudes sol
    join public.cuentas cuenta on cuenta.id=sol.cuenta_id
    where sol.referencia_pey=referencia and cuenta.comercio_id=comercio
    for update of sol;
  if not found then return 'desconocida'; end if;
  select * into strict c from public.cuentas where id=s.cuenta_id for update;

  exacto := s.estado='pendiente' and c.estado='pendiente'
    and s.importe_centavos=importe and c.total_centavos=importe
    and (solicitud_externa is null or solicitud_externa=s.id::text)
    and not exists(select from public.pagos where cuenta_id=c.id);
  insert into public.eventos_pey(comercio_id,evento,transaccion,solicitud_id,centavos,resultado)
    values(comercio,evento_id,transaccion_id,s.id,importe,
      case when exacto then 'confirmado' else 'revision' end)
    on conflict do nothing;
  if not found then return 'duplicado'; end if;

  if not exacto then
    if s.estado='pendiente' and c.estado='pendiente' then
      update public.solicitudes set estado='en_revision' where id=s.id;
      update public.cuentas set estado='en_revision' where id=c.id;
    end if;
    return 'revision';
  end if;

  insert into public.pagos(cuenta_id,solicitud_id,metodo,importe_centavos,transaccion_pey,webhook_validado_en)
    values(c.id,s.id,'codi',importe,transaccion_id,now());
  update public.solicitudes set estado='confirmada' where id=s.id;
  update public.cuentas set estado='liquidada' where id=c.id;
  return 'confirmado';
end $$;
revoke all on function public.confirmar_pey(uuid,text,text,text,bigint,text)
  from public,anon,authenticated;
grant execute on function public.confirmar_pey(uuid,text,text,text,bigint,text) to service_role;

commit;
