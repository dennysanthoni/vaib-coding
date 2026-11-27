import { BackendError, clienteSupabase, leerPagina } from './backend.js'

const camposLinea = 'id,numero,nombre,color,tipo,es_demo'
const camposTramo = 'id,nombre,geojson,es_demo'
const sentidos = ['ida', 'vuelta']

export async function consultarLineas({ soloDemo = false, ...pagina } = {}) {
  let consulta = clienteSupabase().from('lineas').select(camposLinea).order('numero')
  if (soloDemo) consulta = consulta.eq('es_demo', true)
  return leerPagina(consulta, pagina)
}

export async function obtenerRecorridos({ lineaId, sentido, soloDemo = false, ...pagina } = {}) {
  let consulta = clienteSupabase()
    .from('linea_tramos')
    .select(`linea_id,sentido,orden,tramo_id,invertido,linea:lineas!inner(${camposLinea}),tramo:tramos!inner(${camposTramo})`)
    .order('linea_id').order('sentido').order('orden')

  if (lineaId) consulta = consulta.eq('linea_id', lineaId)
  if (sentido) consulta = consulta.eq('sentido', sentido)
  if (soloDemo) consulta = consulta.eq('linea.es_demo', true).eq('tramo.es_demo', true)

  const filas = await leerPagina(consulta, pagina)
  for (const fila of filas) {
    const geometria = fila.tramo?.geojson
    if (geometria?.type !== 'LineString' || geometria.coordinates?.length < 2
      || !Array.isArray(geometria.coordinates)
      || !geometria.coordinates.every(esPosicion)
      || !sentidos.includes(fila.sentido) || !Number.isInteger(fila.orden) || fila.orden <= 0
      || typeof fila.invertido !== 'boolean' || !/^#[0-9A-Fa-f]{6}$/.test(fila.linea?.color)) {
      throw new BackendError('Supabase devolvió un recorrido incompatible con el contrato.', { tipo: 'contrato' })
    }
  }
  return filas
}

function esPosicion(coordenadas) {
  return Array.isArray(coordenadas) && coordenadas.length === 2
    && coordenadas.every(Number.isFinite)
    && Math.abs(coordenadas[0]) <= 180 && Math.abs(coordenadas[1]) <= 90
}

export async function consultarParaderosCercanos({ punto, radio_m, ...pagina }) {
  if (punto?.type !== 'Point' || !esPosicion(punto.coordinates)
    || !Number.isFinite(radio_m) || radio_m <= 0) {
    throw new BackendError('Indica un punto GeoJSON válido y un radio positivo en metros.', { tipo: 'entrada' })
  }

  const [p_longitud, p_latitud] = punto.coordinates
  const consulta = clienteSupabase().rpc('paraderos_cercanos', { p_longitud, p_latitud, p_radio_m: radio_m }, { get: true })
    .order('distancia_m').order('paradero_id')
  return leerPagina(consulta, pagina)
}

export async function obtenerParaderosDeLineas(pagina = {}) {
  const consulta = clienteSupabase().from('linea_paraderos')
    .select('linea_id,sentido,orden,paradero_id,paradero:paraderos!inner(id,nombre,geojson,es_demo)')
    .order('linea_id').order('sentido').order('orden')
  return leerPagina(consulta, pagina)
}

export async function obtenerTramos(pagina = {}) {
  return leerPagina(clienteSupabase().from('tramos').select(camposTramo).order('id'), pagina)
}
