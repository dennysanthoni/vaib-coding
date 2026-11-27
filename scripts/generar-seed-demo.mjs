import { readFile, writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { bloqueosDemo, catalogoDemo } from '../src/lib/demo.js'

const archivo = new URL('../supabase/seed.sql', import.meta.url)
const { lineas, recorridos, paraderos, tramos } = catalogoDemo
const citar = (valor) => typeof valor === 'string' ? `'${valor.replaceAll("'", "''")}'` : String(valor)
const valores = (filas) => filas.map((fila) => `  (${fila.map(citar).join(', ')})`).join(',\n')
const insert = (tabla, campos, filas, conflicto = 'id') =>
  `insert into public.${tabla} (${campos}) values\n${valores(filas)}\non conflict ${conflicto ? `(${conflicto}) ` : ''}do nothing;`
const separarPuntos = ({ coordinates }) => coordinates.map((punto) => punto.join(' ')).join(',')
const uuidAnterior = (grupo, numero) => `'${grupo}0000000-0000-4000-8000-00000000000${numero}'`

const referencia = new Date('2000-01-01T00:00:00Z').getTime()
const bloques = bloqueosDemo(referencia)
const fechaRelativa = (fecha) => {
  const minutos = (Date.parse(fecha) - referencia) / 60_000
  return `statement_timestamp() + interval '${minutos} minutes'`
}

const sql = [
  '-- Generado por node scripts/generar-seed-demo.mjs a partir del catálogo ficticio.',
  '-- Geometrías derivadas de OpenStreetMap contributors, licencia ODbL.',
  '-- Aplica solo en entornos de demostración.',
  'begin;',
  '-- Retira exclusivamente las filas de las dos líneas del seed anterior.',
  ...[['bloqueos', 4, 2], ['lineas', 1, 2], ['tramos', 3, 2], ['paraderos', 2, 3]]
    .map(([tabla, grupo, total]) => `delete from public.${tabla} where es_demo and id in (${
      Array.from({ length: total }, (_, i) => uuidAnterior(grupo, i + 1)).join(', ')});`),
  insert('lineas', 'id, numero, nombre, color, tipo, es_demo',
    lineas.map(({ id, numero, nombre, color, tipo }) => [id, numero, nombre, color, tipo, true])),
  insert('paraderos', 'id, nombre, ubicacion, es_demo',
    [...new Map(paraderos.map(({ paradero }) => [paradero.id, paradero])).values()].map(({ id, nombre, geojson }) =>
      [id, nombre, `SRID=4326;POINT(${geojson.coordinates.join(' ')})`, true])),
  insert('tramos', 'id, nombre, geometria, es_demo',
    tramos.map(({ id, nombre, geojson }) => [id, nombre, `SRID=4326;LINESTRING(${separarPuntos(geojson)})`, true])),
  insert('linea_paraderos', 'linea_id, sentido, orden, paradero_id',
    paraderos.map(({ linea_id, sentido, orden, paradero_id }) => [linea_id, sentido, orden, paradero_id]), ''),
  insert('linea_tramos', 'linea_id, sentido, orden, tramo_id, invertido',
    recorridos.map(({ linea_id, sentido, orden, tramo_id, invertido }) => [linea_id, sentido, orden, tramo_id, invertido]), ''),
  `insert into public.bloqueos (id, tramo_id, motivo, inicia_en, vence_en, es_demo) values\n${
    bloques.map(({ id, tramo_id, motivo, inicia_en, vence_en }) =>
      `  (${[id, tramo_id, motivo].map(citar).join(', ')}, ${fechaRelativa(inicia_en)}, ${fechaRelativa(vence_en)}, true)`).join(',\n')
  }\non conflict (id) do nothing;`,
  'commit;',
].join('\n\n') + '\n'

if (argv.includes('--check')) {
  if ((await readFile(archivo, 'utf8')).replaceAll('\r\n', '\n') !== sql) {
    throw new Error('El seed no coincide con el catálogo. Ejecuta node scripts/generar-seed-demo.mjs.')
  }
  console.log('El seed coincide con el catálogo de demostración.')
} else {
  await writeFile(archivo, sql, 'utf8')
}
