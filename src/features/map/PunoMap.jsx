import { MapContainer, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const punoCenter = [-15.8402, -70.0219]

export default function PunoMap() {
  return (
    <MapContainer center={punoCenter} zoom={14} className="h-[65dvh] min-h-80 w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
    </MapContainer>
  )
}
