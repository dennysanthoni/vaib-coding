-- Datos ficticios para bases de desarrollo. Los nombres y las geometrías son sintéticos.
begin;

insert into public.lineas (id, numero, nombre, color, tipo, es_demo) values
  ('10000000-0000-4000-8000-000000000001', 'DEMO-01', 'Demostración Norte', '#2563EB', 'combi', true),
  ('10000000-0000-4000-8000-000000000002', 'DEMO-02', 'Demostración Sur', '#B45309', 'micro', true)
on conflict (id) do nothing;

insert into public.paraderos (id, nombre, ubicacion, es_demo) values
  ('20000000-0000-4000-8000-000000000001', 'Paradero ficticio A', 'SRID=4326;POINT(-70.024 -15.838)', true),
  ('20000000-0000-4000-8000-000000000002', 'Paradero ficticio B', 'SRID=4326;POINT(-70.021 -15.840)', true),
  ('20000000-0000-4000-8000-000000000003', 'Paradero ficticio C', 'SRID=4326;POINT(-70.018 -15.842)', true)
on conflict (id) do nothing;

insert into public.tramos (id, nombre, geometria, es_demo) values
  ('30000000-0000-4000-8000-000000000001', 'Tramo ficticio compartido A–B',
    'SRID=4326;LINESTRING(-70.024 -15.838,-70.021 -15.840)', true),
  ('30000000-0000-4000-8000-000000000002', 'Tramo ficticio B–C',
    'SRID=4326;LINESTRING(-70.021 -15.840,-70.018 -15.842)', true)
on conflict (id) do nothing;

insert into public.linea_paraderos (linea_id, sentido, orden, paradero_id)
select ('10000000-0000-4000-8000-00000000000' || linea)::uuid, sentido, orden,
       ('20000000-0000-4000-8000-00000000000' || paradero)::uuid
from (values (1,'ida',1,1), (1,'ida',2,2), (1,'ida',3,3),
             (2,'vuelta',1,2), (2,'vuelta',2,1)) demo(linea, sentido, orden, paradero)
on conflict do nothing;

insert into public.linea_tramos (linea_id, sentido, orden, tramo_id, invertido)
select ('10000000-0000-4000-8000-00000000000' || linea)::uuid, sentido, orden,
       ('30000000-0000-4000-8000-00000000000' || tramo)::uuid, invertido
from (values (1,'ida',1,1,false), (1,'ida',2,2,false),
             (2,'vuelta',1,1,true)) demo(linea, sentido, orden, tramo, invertido)
on conflict do nothing;

insert into public.bloqueos (id, tramo_id, motivo, inicia_en, vence_en, es_demo) values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
    'Bloqueo ficticio de demostración', statement_timestamp() - interval '5 minutes',
    statement_timestamp() + interval '2 hours', true),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002',
    'Bloqueo ficticio ya vencido', statement_timestamp() - interval '2 hours',
    statement_timestamp() - interval '1 hour', true)
on conflict (id) do nothing;

commit;
