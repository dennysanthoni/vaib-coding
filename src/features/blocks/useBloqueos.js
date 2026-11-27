import { useEffect, useRef, useState } from 'react'
import { leerTodas } from '../../lib/services/backend.js'
import {
  consultarBloqueosActivos, crearBloqueo, liberarBloqueo, suscribirCambiosBloqueos,
} from '../../lib/services/bloqueos.js'
import { bloqueosDemo } from '../../lib/demo.js'

export function useBloqueos(demo) {
  const [remoto, setRemoto] = useState({ estado: 'cargando', filas: [] })
  const [simulados, setSimulados] = useState(() => demo ? bloqueosDemo() : [])
  const [ahora, setAhora] = useState(Date.now)
  const recargarActual = useRef(null)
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
    recargarActual.current = recargar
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
      recargarActual.current = null
      abort.abort()
      clearInterval(sondeo)
      void cancelar?.().catch(() => {})
    }
  }, [demo])

  async function crear({ tramoId, motivo, minutos }) {
    const razon = motivo.trim()
    if (!razon || razon.length > 500 || !Number.isInteger(minutos) || minutos < 1 || minutos > 1440) {
      throw new Error('Ingresa un motivo y una duración válida entre 1 y 1440 minutos.')
    }
    const fin = new Date(Date.now() + minutos * 60_000).toISOString()
    if (demo) {
      const inicio = new Date().toISOString()
      const fila = {
        id: globalThis.crypto.randomUUID(), tramo_id: tramoId, motivo: razon, vence_en: fin,
        inicia_en: inicio, creado_en: inicio, liberado_en: null, es_demo: true,
      }
      setSimulados((filas) => [...filas, fila])
      return
    }
    await crearBloqueo({ tramo_id: tramoId, motivo: razon, vence_en: fin })
    await recargarActual.current?.()
  }

  async function liberar(id) {
    if (demo) {
      const liberado_en = new Date().toISOString()
      setSimulados((filas) => filas.map((fila) => fila.id === id ? { ...fila, liberado_en } : fila))
      return
    }
    try {
      await liberarBloqueo(id)
    } finally {
      await recargarActual.current?.()
    }
  }

  const fuente = demo ? { estado: 'listo', filas: simulados } : remoto
  const activos = fuente.filas.filter((fila) => !fila.liberado_en && Date.parse(fila.vence_en) > ahora)
  return { ...fuente, ahora, activos, crear, liberar }
}
