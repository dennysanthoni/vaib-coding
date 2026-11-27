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
  recorridos: [[0, 1], [0]].flatMap((indices, i) => indices.map((indice, orden) => ({
    linea_id: lineas[i].id, sentido: sentidos[i], orden: orden + 1, invertido: i === 1,
    tramo_id: tramos[indice].id, linea: lineas[i], tramo: tramos[indice],
  }))),
  paraderos: [[0, 1, 2], [1, 0]].flatMap((indices, i) => indices.map((indice, orden) => ({
    linea_id: lineas[i].id, sentido: sentidos[i], orden: orden + 1,
    paradero_id: paraderos[indice].id, paradero: paraderos[indice],
  }))),
}
