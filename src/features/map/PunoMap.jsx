import { useEffect, useState } from 'react'
import { MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { obtenerRecorridos } from '../../lib/services/transporte.js'

const punoCenter = [-15.8402, -70.0219]

export default function PunoMap() {
  const [demo, setDemo] = useState({ estado: 'cargando', filas: [] })

  useEffect(() => {
    const abort = new AbortController()
    obtenerRecorridos({ soloDemo: true, signal: abort.signal })
      .then((filas) => {
        if (!abort.signal.aborted) setDemo({ estado: filas.length ? 'listo' : 'vacio', filas })
      })
      .catch((error) => {
        if (!abort.signal.aborted) setDemo({ estado: 'error', filas: [], error })
      })
    return () => abort.abort()
  }, [])

  return (
    <>
      <MapContainer center={punoCenter} zoom={14} className="h-[65dvh] min-h-80 w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        {demo.filas.map(({ linea_id, sentido, orden, invertido, linea, tramo }) => {
          const positions = tramo.geojson.coordinates.map(([longitud, latitud]) => [latitud, longitud])
          if (invertido) positions.reverse()
          return (
            <Polyline
              key={`${linea_id}-${sentido}-${orden}`}
              positions={positions}
              pathOptions={{
                color: linea.color,
                weight: linea.tipo === 'micro' ? 4 : 8,
                dashArray: linea.tipo === 'micro' ? '8 6' : undefined,
              }}
            >
              <Tooltip>{linea.numero} · {linea.nombre} (ficticio)</Tooltip>
            </Polyline>
          )
        })}
      </MapContainer>
      <div className="border-t border-slate-300 bg-white px-4 py-3 text-sm text-slate-700" role="status">
        {demo.estado === 'cargando' && 'Cargando recorridos de demostración…'}
        {demo.estado === 'vacio' && 'No hay recorridos de demostración disponibles.'}
        {demo.estado === 'error' && `No se pudieron cargar los recorridos. ${demo.error.message}`}
        {demo.estado === 'listo' && 'Recorridos ficticios de demostración'}
      </div>
    </>
  )
}
