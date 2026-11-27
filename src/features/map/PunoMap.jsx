import { useEffect } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { posiciones } from './geometria.js'
import LineasMapa from './LineasMapa.jsx'
import PuntosMapa from './PuntosMapa.jsx'
import TramosMapa from './TramosMapa.jsx'

const punoCenter = [-15.8402, -70.0219]

function EncuadreLinea({ recorridos, habilitado }) {
  const mapa = useMap()
  useEffect(() => {
    if (!habilitado || new Set(recorridos.map(({ linea_id }) => linea_id)).size !== 1) return
    mapa.fitBounds(recorridos.flatMap(posiciones), { padding: [24, 24], maxZoom: 16, animate: false })
  }, [mapa, recorridos, habilitado])
  return null
}

export default function PunoMap({ recorridos, paraderos, busqueda, modoPunto, recomendacion, vias }) {
  return (
    <MapContainer center={punoCenter} zoom={14} className="h-full min-h-[52dvh] w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <LineasMapa recorridos={recorridos} paraderos={paraderos} />
      <EncuadreLinea recorridos={recorridos} habilitado={!recomendacion && !modoPunto && !vias.eligiendo} />
      <PuntosMapa busqueda={busqueda} modoPunto={modoPunto} recomendacion={recomendacion} />
      <TramosMapa {...vias} />
    </MapContainer>
  )
}
