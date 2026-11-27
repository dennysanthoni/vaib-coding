begin;

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
set local search_path = public, extensions;

create table public.lineas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (btrim(numero) <> ''),
  nombre text not null check (btrim(nombre) <> ''),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  tipo text not null check (tipo in ('combi', 'micro')),
  es_demo boolean not null default false
);

create table public.paraderos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  ubicacion extensions.geometry(Point, 4326) not null,
  geojson jsonb generated always as (extensions.st_asgeojson(ubicacion)::jsonb) stored,
  es_demo boolean not null default false,
  check (not extensions.st_isempty(ubicacion)
    and extensions.st_x(ubicacion) between -180 and 180
    and extensions.st_y(ubicacion) between -90 and 90)
);
create index paraderos_geografia_idx on public.paraderos using gist ((ubicacion::extensions.geography));

create table public.tramos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  geometria extensions.geometry(LineString, 4326) not null,
  geojson jsonb generated always as (extensions.st_asgeojson(geometria)::jsonb) stored,
  es_demo boolean not null default false,
  check (extensions.st_isvalid(geometria)
    and not extensions.st_isempty(geometria)
    and extensions.st_xmin(geometria) >= -180 and extensions.st_xmax(geometria) <= 180
    and extensions.st_ymin(geometria) >= -90 and extensions.st_ymax(geometria) <= 90)
);
create index tramos_geometria_idx on public.tramos using gist (geometria);

create table public.linea_paraderos (
  linea_id uuid not null references public.lineas(id) on delete cascade,
  sentido text not null check (sentido in ('ida', 'vuelta')),
  orden integer not null check (orden > 0),
  paradero_id uuid not null references public.paraderos(id),
  primary key (linea_id, sentido, orden)
);
create index linea_paraderos_paradero_idx on public.linea_paraderos (paradero_id);

create table public.linea_tramos (
  linea_id uuid not null references public.lineas(id) on delete cascade,
  sentido text not null check (sentido in ('ida', 'vuelta')),
  orden integer not null check (orden > 0),
  tramo_id uuid not null references public.tramos(id),
  invertido boolean not null default false,
  primary key (linea_id, sentido, orden)
);
create index linea_tramos_tramo_idx on public.linea_tramos (tramo_id);

create table public.perfiles (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'usuario' check (rol in ('usuario', 'operador'))
);

create table public.bloqueos (
  id uuid primary key default gen_random_uuid(),
  tramo_id uuid not null references public.tramos(id),
  motivo text not null check (char_length(btrim(motivo)) between 1 and 500),
  inicia_en timestamptz not null default statement_timestamp(),
  vence_en timestamptz not null,
  liberado_en timestamptz,
  creado_en timestamptz not null default statement_timestamp(),
  es_demo boolean not null default false,
  check (isfinite(inicia_en) and isfinite(vence_en) and vence_en > inicia_en),
  check (liberado_en is null or liberado_en >= creado_en)
);
create index bloqueos_tramo_idx on public.bloqueos (tramo_id);
create index bloqueos_vigencia_idx on public.bloqueos (vence_en, inicia_en)
  where liberado_en is null;

-- La única columna de actualización para el cliente es liberado_en.
create function public.sellar_liberacion_bloqueo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.liberado_en is null and new.liberado_en is not null then
    new.liberado_en := statement_timestamp();
  end if;
  return new;
end;
$$;
revoke execute on function public.sellar_liberacion_bloqueo() from public, anon, authenticated;

create trigger sellar_liberacion
  before update of liberado_en on public.bloqueos
  for each row execute function public.sellar_liberacion_bloqueo();

create view public.bloqueos_activos with (security_invoker = true) as
select *
from public.bloqueos
where liberado_en is null
  and inicia_en <= statement_timestamp()
  and statement_timestamp() < vence_en;

alter table public.lineas enable row level security;
alter table public.paraderos enable row level security;
alter table public.tramos enable row level security;
alter table public.linea_paraderos enable row level security;
alter table public.linea_tramos enable row level security;
alter table public.perfiles enable row level security;
alter table public.bloqueos enable row level security;

create policy lectura_publica on public.lineas for select to anon, authenticated using (true);
create policy lectura_publica on public.paraderos for select to anon, authenticated using (true);
create policy lectura_publica on public.tramos for select to anon, authenticated using (true);
create policy lectura_publica on public.linea_paraderos for select to anon, authenticated using (true);
create policy lectura_publica on public.linea_tramos for select to anon, authenticated using (true);
create policy lectura_publica on public.bloqueos for select to anon, authenticated using (true);
create policy perfil_propio on public.perfiles for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy operador_crea_bloqueo on public.bloqueos for insert to authenticated
  with check (
    (select exists (
      select 1 from public.perfiles
      where usuario_id = (select auth.uid()) and rol = 'operador'
    ))
    and vence_en > statement_timestamp()
  );

create policy operador_libera_bloqueo on public.bloqueos for update to authenticated
  using (
    (select exists (
      select 1 from public.perfiles
      where usuario_id = (select auth.uid()) and rol = 'operador'
    ))
    and liberado_en is null and vence_en > statement_timestamp()
  )
  with check (liberado_en = statement_timestamp());

grant usage on schema public, extensions to anon, authenticated, service_role;
revoke all on table public.lineas, public.paraderos, public.tramos, public.linea_paraderos,
  public.linea_tramos, public.perfiles, public.bloqueos, public.bloqueos_activos
  from public, anon, authenticated, service_role;

grant select on table public.lineas, public.paraderos, public.tramos, public.linea_paraderos,
  public.linea_tramos, public.bloqueos, public.bloqueos_activos to anon, authenticated;
grant select on public.perfiles to authenticated;
grant insert (tramo_id, motivo, inicia_en, vence_en),
  update (liberado_en) on public.bloqueos to authenticated;
grant select, insert, update, delete on table public.lineas, public.paraderos, public.tramos,
  public.linea_paraderos, public.linea_tramos, public.perfiles, public.bloqueos to service_role;
grant select on public.bloqueos_activos to service_role;

alter publication supabase_realtime add table public.bloqueos;

commit;
