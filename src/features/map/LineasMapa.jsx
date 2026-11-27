import { memo } from 'react'
import { CircleMarker, Polyline, Tooltip } from 'react-leaflet'
import { posicion, posiciones } from './geometria.js'

export default memo(function LineasMapa({ recorridos, paraderos }) {
  const lineas = new Map()
  for (const fila of recorridos) {
    if (!lineas.has(fila.linea_id)) lineas.set(fila.linea_id, { linea: fila.linea, tramos: new Map() })
    lineas.get(fila.linea_id).tramos.set(fila.tramo_id, fila)
  }

  const paradas = new Map()
  for (const { paradero, linea_id } of paraderos) {
    if (!paradas.has(paradero.id)) paradas.set(paradero.id, { paradero, lineas: new Set() })
    const linea = lineas.get(linea_id)?.linea
    if (linea) paradas.get(paradero.id).lineas.add(linea)
  }

  return (
    <>
      {[...lineas.values()].map(({ linea, tramos }) => (
        <Polyline key={linea.id} positions={[...tramos.values()].map(posiciones)} className="recorrido-linea"
          pathOptions={{
            color: linea.color, weight: linea.tipo === 'micro' ? 4 : 6,
            dashArray: linea.tipo === 'micro' ? '9 8' : undefined,
          }}>
          <Tooltip>{linea.numero} · {linea.nombre}{linea.es_demo ? ' (ficticia)' : ''}</Tooltip>
        </Polyline>
      ))}
      {[...paradas.values()].map(({ paradero, lineas: asociadas }) => {
        const redes = [...asociadas]
        return (
          <CircleMarker key={paradero.id} center={posicion(paradero.geojson.coordinates)}
            radius={5} className="paradero-linea"
            pathOptions={{ color: redes[0]?.color ?? '#475569', fillColor: '#fff', fillOpacity: 1 }}>
            <Tooltip>{paradero.nombre}{redes.length > 0 ? ` · ${redes.map(({ numero }) => numero).join(', ')}` : ''}</Tooltip>
          </CircleMarker>
        )
      })}
    </>
  )
})
