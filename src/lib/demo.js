// Catálogo ficticio de supabase/seed.sql, con los mismos UUID y coordenadas.
const id = (grupo, numero) => `${grupo}0000000-0000-4000-8000-00000000000${numero}`
const coordenadas = [[-70.024, -15.838], [-70.021, -15.840], [-70.018, -15.842]]

const lineas = [
  { id: id(1, 1), numero: 'DEMO-01', nombre: 'Demostración Norte', color: '#2563EB', tipo: 'combi', es_demo: true },
  { id: id(1, 2), numero: 'DEMO-02', nombre: 'Demostración Sur', color: '#B45309', tipo: 'micro', es_demo: true },
]
const paraderos = coordenadas.map((coordinates, i) => ({
  id: id(2, i + 1), nombre: `Paradero ficticio ${'ABC'[i]}`,
  geojson: { type: 'Point', coordinates }, es_demo: true,
}))
const tramos = ['Tramo ficticio compartido A–B', 'Tramo ficticio B–C'].map((nombre, i) => ({
  id: id(3, i + 1), nombre, geojson: { type: 'LineString', coordinates: coordenadas.slice(i, i + 2) },
  es_demo: true,
}))
const sentidos = ['ida', 'vuelta']

export const catalogoDemo = {
  lineas,
  tramos,
  recorridos: [[0, 1], [0]].flatMap((indices, i) => indices.map((indice, orden) => ({
    linea_id: lineas[i].id, sentido: sentidos[i], orden: orden + 1, invertido: i === 1,
    tramo_id: tramos[indice].id, linea: lineas[i], tramo: tramos[indice],
  }))),
  paraderos: [[0, 1, 2], [1, 0]].flatMap((indices, i) => indices.map((indice, orden) => ({
    linea_id: lineas[i].id, sentido: sentidos[i], orden: orden + 1,
    paradero_id: paraderos[indice].id, paradero: paraderos[indice],
  }))),
}

export function bloqueosDemo(ahora = Date.now()) {
  const fecha = (minutos) => new Date(ahora + minutos * 60_000).toISOString()
  return [
    { id: id(4, 1), tramo_id: tramos[0].id, motivo: 'Bloqueo ficticio de demostración',
      inicia_en: fecha(-5), vence_en: fecha(120), creado_en: fecha(-5), liberado_en: null, es_demo: true },
    { id: id(4, 2), tramo_id: tramos[1].id, motivo: 'Bloqueo ficticio ya vencido',
      inicia_en: fecha(-120), vence_en: fecha(-60), creado_en: fecha(-120), liberado_en: null, es_demo: true },
  ]
}
