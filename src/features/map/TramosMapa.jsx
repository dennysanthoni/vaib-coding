import { Polyline, Tooltip } from 'react-leaflet'
import { posiciones } from './geometria.js'

export default function TramosMapa({ tramos, bloqueados, eligiendo, seleccionado, seleccionar }) {
  return [...tramos.values()].filter(({ id }) => eligiendo || bloqueados.has(id) || id === seleccionado)
    .map((tramo) => {
      const bloqueado = bloqueados.has(tramo.id)
      return (
        <Polyline key={JSON.stringify([tramo.id, eligiendo, bloqueado])} positions={posiciones({ tramo })}
          className={bloqueado ? 'tramo-bloqueado' : 'tramo-operador'}
          interactive={eligiendo || bloqueado} bubblingMouseEvents={!eligiendo}
          eventHandlers={eligiendo ? { click: () => seleccionar(tramo.id) } : undefined}
          pathOptions={{
            color: bloqueado ? '#dc2626' : tramo.id === seleccionado ? '#d97706' : '#475569',
            weight: bloqueado ? 10 : 8, opacity: 0.95,
          }}>
          <Tooltip>{tramo.nombre}{bloqueado ? ' · Bloqueado' : ''}</Tooltip>
        </Polyline>
      )
    })
}
