import { useEffect, useState } from 'react'
import { leerTodas } from '../../lib/services/backend.js'
import { consultarBloqueosActivos, suscribirCambiosBloqueos } from '../../lib/services/bloqueos.js'

export function useBloqueos(demo) {
  const [remoto, setRemoto] = useState({ estado: 'cargando', filas: [] })
  const [ahora, setAhora] = useState(Date.now)
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(reloj)
  }, [])

  useEffect(() => {
    if (demo) return
    const abort = new AbortController()
    let revision = 0
    const recargar = async () => {
      const actual = ++revision
      try {
        const filas = await leerTodas(consultarBloqueosActivos, abort.signal)
        if (!abort.signal.aborted && actual === revision) setRemoto({ estado: 'listo', filas })
      } catch (error) {
        if (!abort.signal.aborted && actual === revision) {
          setRemoto((previo) => ({ estado: 'error', filas: previo.filas, error }))
        }
      }
    }
    void recargar()
    let cancelar
    try {
      cancelar = suscribirCambiosBloqueos(recargar, {
        alEstado: (estado) => { if (estado === 'SUBSCRIBED') void recargar() },
      })
    } catch {
      // La consulta pública muestra el error y el sondeo permite recuperarse.
    }
    const sondeo = setInterval(recargar, 15000)
    return () => {
      abort.abort()
      clearInterval(sondeo)
      void cancelar?.().catch(() => {})
    }
  }, [demo])

  const fuente = demo ? { estado: 'listo', filas: [] } : remoto
  const activos = fuente.filas.filter((fila) => !fila.liberado_en && Date.parse(fila.vence_en) > ahora)
  return { ...fuente, ahora, activos }
}
