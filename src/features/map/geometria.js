export function posicion([longitud, latitud]) {
  return [latitud, longitud]
}

export function posiciones({ tramo, invertido }) {
  const puntos = tramo.geojson.coordinates.map(posicion)
  return invertido ? puntos.reverse() : puntos
}
