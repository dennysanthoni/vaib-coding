import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { posicion, posiciones } from './geometria.js'
import PuntosMapa from './PuntosMapa.jsx'

const punoCenter = [-15.8402, -70.0219]

export default function PunoMap({ recorridos, paraderos, colores, busqueda, recomendacion, children }) {
  return (
    <MapContainer center={punoCenter} zoom={14} className="h-full min-h-[52dvh] w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {recorridos.map((fila) => (
        <Polyline key={`${fila.linea_id}-${fila.sentido}-${fila.orden}`}
          positions={posiciones(fila)}
          pathOptions={{
            color: fila.linea.color, weight: fila.linea.tipo === 'micro' ? 4 : 7,
            dashArray: fila.linea.tipo === 'micro' ? '9 8' : undefined,
            className: 'recorrido-linea', bubblingMouseEvents: true,
          }}>
          <Tooltip>{fila.linea.numero} · {fila.linea.nombre}</Tooltip>
        </Polyline>
      ))}
      {paraderos.map(({ paradero, linea_id }) => (
        <CircleMarker key={`${linea_id}-${paradero.id}`} center={posicion(paradero.geojson.coordinates)}
          radius={5} pathOptions={{ color: colores.get(linea_id), fillColor: '#fff', fillOpacity: 1, className: 'paradero-linea' }}>
          <Tooltip>{paradero.nombre}</Tooltip>
        </CircleMarker>
      ))}
      <PuntosMapa busqueda={busqueda} recomendacion={recomendacion} />
      {children}
    </MapContainer>
  )
}
