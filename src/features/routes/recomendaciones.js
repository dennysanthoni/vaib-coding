const clave = ({ linea_id, sentido }) => `${linea_id}:${sentido}`

export function distanciaMetros([lonA, latA], [lonB, latB]) {
  const rad = Math.PI / 180
  const a = Math.sin((latB - latA) * rad / 2) ** 2
    + Math.cos(latA * rad) * Math.cos(latB * rad) * Math.sin((lonB - lonA) * rad / 2) ** 2
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, a)))
}

function agrupar(filas) {
  const grupos = Map.groupBy(filas, clave)
  for (const grupo of grupos.values()) grupo.sort((a, b) => a.orden - b.orden)
  return grupos
}

function intervalo(tramos, abordaje, descenso) {
  const extremos = tramos.map(({ tramo, invertido }) => {
    const coords = tramo.geojson.coordinates
    return invertido ? [coords.at(-1), coords[0]] : [coords[0], coords.at(-1)]
  })
  const candidatos = (paradero, lado) => {
    const distancias = extremos.map((extremo) => distanciaMetros(paradero.geojson.coordinates, extremo[lado]))
    const tolerancia = distancias.some((distancia) => distancia <= 1) ? 1 : 35
    return distancias.flatMap((distancia, indice) => distancia <= tolerancia ? [indice] : [])
  }
  const finales = new Set(candidatos(descenso, 1))
  const opciones = []
  for (const inicio of candidatos(abordaje, 0)) {
    for (let fin = inicio; fin < extremos.length; fin++) {
      if (fin > inicio && distanciaMetros(extremos[fin - 1][1], extremos[fin][0]) > 35) break
      if (finales.has(fin)) opciones.push(tramos.slice(inicio, fin + 1))
    }
  }
  return opciones.length === 1 ? opciones[0] : tramos
}

export function recomendar(catalogo, origen, destino, bloqueados) {
  const cercanosOrigen = new Map(origen.map((fila) => [fila.paradero_id, fila.distancia_m]))
  const cercanosDestino = new Map(destino.map((fila) => [fila.paradero_id, fila.distancia_m]))
  const recorridos = agrupar(catalogo.recorridos)
  const resultados = []

  for (const [grupo, paradas] of agrupar(catalogo.paraderos)) {
    const tramos = recorridos.get(grupo)
    if (!tramos?.length) continue
    let mejor
    for (const a of paradas) {
      if (!cercanosOrigen.has(a.paradero_id)) continue
      for (const b of paradas) {
        if (a.orden >= b.orden || a.paradero_id === b.paradero_id || !cercanosDestino.has(b.paradero_id)) continue
        const viaje = intervalo(tramos, a.paradero, b.paradero)
        if (viaje.some(({ tramo_id }) => bloqueados.has(tramo_id))) continue
        const subida = cercanosOrigen.get(a.paradero_id)
        const bajada = cercanosDestino.get(b.paradero_id)
        const caminata = subida + bajada
        if (mejor && mejor.caminata <= caminata) continue
        mejor = {
          id: grupo, linea_id: a.linea_id, linea: tramos[0].linea, sentido: a.sentido,
          abordaje: { paradero_id: a.paradero_id, orden: a.orden, distancia_m: subida, paradero: a.paradero },
          descenso: { paradero_id: b.paradero_id, orden: b.orden, distancia_m: bajada, paradero: b.paradero },
          tramos: viaje, caminata,
        }
      }
    }
    if (mejor) resultados.push(mejor)
  }
  return resultados.sort((a, b) => a.caminata - b.caminata)
}
