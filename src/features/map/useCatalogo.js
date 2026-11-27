import { useEffect, useState } from 'react'
import { catalogoDemo } from '../../lib/demo.js'
import { consultarLineas, obtenerParaderosDeLineas, obtenerRecorridos } from '../../lib/services/transporte.js'
import { leerTodas } from '../../lib/services/backend.js'

export function useCatalogo(demo) {
  const [remoto, setRemoto] = useState({ estado: 'cargando' })
  useEffect(() => {
    if (demo) return
    const abort = new AbortController()
    const leer = (consulta) => leerTodas(consulta, abort.signal)
    Promise.all([leer(consultarLineas), leer(obtenerRecorridos), leer(obtenerParaderosDeLineas)])
      .then(([lineas, recorridos, paraderos]) => {
        if (!abort.signal.aborted) setRemoto({ estado: 'listo', catalogo: { lineas, recorridos, paraderos } })
      })
      .catch((error) => {
        if (!abort.signal.aborted) setRemoto({ estado: 'error', error })
      })
    return () => abort.abort()
  }, [demo])
  return demo ? { estado: 'listo', catalogo: catalogoDemo } : remoto
}
