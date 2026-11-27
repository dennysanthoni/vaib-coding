import datos from './catalogo-demo.json' with { type: 'json' }

// Identificadores estables reservados al catálogo ficticio.
const id = (grupo, numero) => `a${grupo}000000-0000-4000-8000-${String(numero).padStart(12, '0')}`

const lineas = datos.lineas.map(([nombre, color, tipo], i) => ({
  id: id(1, i + 1), numero: String(i + 1).padStart(2, '0'), nombre, color, tipo, es_demo: true,
}))
const paraderos = datos.paraderos.map(([nombre, lon, lat], i) => ({
  id: id(2, i + 1), nombre, geojson: { type: 'Point', coordinates: [lon, lat] }, es_demo: true,
}))
const tramos = datos.tramos.map(([nombre, coordinates], i) => ({
  id: id(3, i + 1), nombre, geojson: { type: 'LineString', coordinates }, es_demo: true,
}))

const recorridos = []
const lineaParaderos = []
datos.lineas.forEach(([, , , paradas, segmentos], i) => {
  const linea = lineas[i]
  for (const sentido of ['ida', 'vuelta']) {
    const ida = sentido === 'ida'
    const trayecto = ida ? segmentos : segmentos.toReversed().map((segmento) => -segmento)
    const paradasOrdenadas = ida ? paradas : paradas.toReversed()

    trayecto.forEach((segmento, orden) => {
      const tramo = tramos[Math.abs(segmento) - 1]
      recorridos.push({
        linea_id: linea.id, sentido, orden: orden + 1, invertido: segmento < 0,
        tramo_id: tramo.id, linea, tramo,
      })
    })
    paradasOrdenadas.forEach((indice, orden) => {
      const paradero = paraderos[indice - 1]
      lineaParaderos.push({
        linea_id: linea.id, sentido, orden: orden + 1, paradero_id: paradero.id, paradero,
      })
    })
  }
})

export const catalogoDemo = { lineas, tramos, recorridos, paraderos: lineaParaderos }

export function bloqueosDemo(ahora = Date.now()) {
  const fecha = (minutos) => new Date(ahora + minutos * 60_000).toISOString()
  return (datos.bloqueos ?? []).map(([tramo, motivo, inicio, fin], i) => ({
    id: id(4, i + 1), tramo_id: tramos[tramo - 1].id, motivo, inicia_en: fecha(inicio),
    vence_en: fecha(fin), creado_en: fecha(inicio), liberado_en: null, es_demo: true,
  }))
}
