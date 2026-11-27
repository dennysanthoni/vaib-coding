begin;

create function public.paraderos_cercanos(
  p_longitud double precision,
  p_latitud double precision,
  p_radio_m double precision
)
returns table (
  paradero_id uuid,
  nombre text,
  geojson jsonb,
  es_demo boolean,
  distancia_m double precision
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  origen extensions.geography;
begin
  if (p_longitud between -180 and 180 and p_latitud between -90 and 90
      and p_radio_m > 0 and p_radio_m < 'Infinity'::double precision) is not true then
    raise exception 'Punto o radio inválido' using errcode = '22023';
  end if;

  origen := extensions.st_setsrid(extensions.st_makepoint(p_longitud, p_latitud), 4326)::extensions.geography;

  return query
  select p.id, p.nombre, p.geojson, p.es_demo,
         extensions.st_distance(p.ubicacion::extensions.geography, origen)
  from public.paraderos as p
  where extensions.st_dwithin(p.ubicacion::extensions.geography, origen, p_radio_m)
  order by 5, p.id;
end;
$$;

revoke all on function public.paraderos_cercanos(double precision, double precision, double precision)
  from public, anon, authenticated, service_role;
grant execute on function public.paraderos_cercanos(double precision, double precision, double precision)
  to anon, authenticated, service_role;

commit;
