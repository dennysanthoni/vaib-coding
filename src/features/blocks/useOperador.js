import { useEffect, useState } from 'react'
import { cerrarSesion, consultarPermisosOperador, iniciarSesion, observarSesion } from '../../lib/services/autenticacion.js'

const ciudadano = { estado: 'listo', usuario: null, esOperador: false }

export function useOperador(demo, abierto) {
  const [remoto, setRemoto] = useState({ ...ciudadano, estado: 'cargando' })
  const [simulado, setSimulado] = useState(false)

  useEffect(() => {
    if (demo || !abierto) return
    let activo = true
    let version = 0
    let espera
    const limpiar = () => {
      activo = false
      clearTimeout(espera)
    }
    try {
      const cancelar = observarSesion((evento, sesion) => {
        clearTimeout(espera)
        const actual = ++version
        if (!sesion) {
          setRemoto(ciudadano)
          return
        }
        if (evento !== 'TOKEN_REFRESHED') setRemoto({ ...ciudadano, estado: 'cargando' })
        // Las llamadas Auth deben ocurrir fuera del callback de onAuthStateChange.
        espera = setTimeout(async () => {
          try {
            const permisos = await consultarPermisosOperador()
            if (activo && actual === version) setRemoto({ estado: 'listo', ...permisos })
          } catch (error) {
            if (activo && actual === version) setRemoto({ ...ciudadano, estado: 'error', error })
          }
        }, 0)
      })
      return () => { limpiar(); cancelar() }
    } catch (error) {
      const aviso = setTimeout(() => setRemoto({ ...ciudadano, estado: 'error', error }), 0)
      return () => clearTimeout(aviso)
    }
  }, [demo, abierto])

  return {
    acceso: demo
      ? { ...ciudadano, usuario: simulado ? { id: 'simulado' } : null, esOperador: simulado }
      : remoto,
    iniciar: demo ? async () => setSimulado(true) : iniciarSesion,
    salir: demo ? async () => setSimulado(false) : cerrarSesion,
  }
}
