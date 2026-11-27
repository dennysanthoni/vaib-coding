import { CircleMarker, Polyline, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { useEffect } from 'react'
import { posicion, posiciones } from './geometria.js'

export default function PuntosMapa({ busqueda, modoPunto, recomendacion }) {
  const mapa = useMap()
  useMapEvents({ click: ({ latlng }) => { if (modoPunto) busqueda.elegirPunto(latlng) } })
  const eligiendo = modoPunto
  useEffect(() => {
    const contenedor = mapa.getContainer()
    contenedor.classList.toggle('!cursor-crosshair', Boolean(eligiendo))
    return () => contenedor.classList.remove('!cursor-crosshair')
  }, [mapa, eligiendo])

  useEffect(() => {
    if (!recomendacion) return
    const puntos = recomendacion.tramos.flatMap(posiciones)
    mapa.fitBounds(puntos, { padding: [32, 32], maxZoom: 16, animate: false })
  }, [mapa, recomendacion])

  return (
    <>
      {recomendacion?.tramos.map((fila) => (
        <Polyline key={fila.orden} positions={posiciones(fila)} className="recorrido-recomendado" interactive={false}
          pathOptions={{ color: '#0f766e', weight: 9, opacity: 0.95 }} />
      ))}
      {Object.entries(busqueda.puntos).filter(([, punto]) => punto).map(([campo, punto]) => (
        <CircleMarker key={campo} center={posicion(punto.coordinates)} radius={8} interactive={false}
          pathOptions={{ color: '#fff', fillColor: campo === 'origen' ? '#0369a1' : '#7e22ce', fillOpacity: 1 }}>
          <Tooltip permanent direction="top">{campo === 'origen' ? 'Origen' : 'Destino'}</Tooltip>
        </CircleMarker>
      ))}
      {recomendacion && ['abordaje', 'descenso'].map((campo) => (
        <CircleMarker key={campo} center={posicion(recomendacion[campo].paradero.geojson.coordinates)} radius={6} interactive={false}
          pathOptions={{ color: '#065f46', fillColor: '#fff', fillOpacity: 1 }}>
          <Tooltip permanent direction="bottom">{campo === 'abordaje' ? 'Sube aquí' : 'Baja aquí'}</Tooltip>
        </CircleMarker>
      ))}
    </>
  )
}
