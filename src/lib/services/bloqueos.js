import { BackendError, clienteSupabase, datosBackend, leerPagina } from './backend.js'

export async function consultarBloqueosActivos({ tramoId, ...pagina } = {}) {
  let consulta = clienteSupabase().from('bloqueos_activos')
    .select('id,tramo_id,motivo,inicia_en,vence_en,liberado_en,creado_en,es_demo')
    .order('vence_en').order('id')
  if (tramoId) consulta = consulta.eq('tramo_id', tramoId)
  return leerPagina(consulta, pagina)
}

let siguienteCanal = 0

export function suscribirCambiosBloqueos(alCambiar, { alEstado, alError } = {}) {
  const cliente = clienteSupabase()
  const filtro = { schema: 'public', table: 'bloqueos' }
  let activo = true
  const notificar = (cambio) => {
    if (activo) alCambiar(cambio)
  }
  const canal = cliente.channel(`bloqueos-${++siguienteCanal}`)
    .on('postgres_changes', { ...filtro, event: 'INSERT' }, notificar)
    .on('postgres_changes', { ...filtro, event: 'UPDATE' }, notificar)
    .subscribe((estado, cause) => {
      if (!activo) return
      alEstado?.(estado)
      if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') {
        alError?.(new BackendError('La suscripción de bloqueos se interrumpió.', {
          tipo: 'realtime', code: estado, cause,
        }))
      }
    })

  return async () => {
    if (!activo) return
    activo = false
    await cliente.removeChannel(canal)
  }
}

export async function crearBloqueo({ tramo_id, motivo, vence_en }) {
  return datosBackend(await clienteSupabase().from('bloqueos')
    .insert({ tramo_id, motivo, vence_en }).select('id').single())
}

export async function liberarBloqueo(id) {
  const fila = datosBackend(await clienteSupabase().from('bloqueos')
    .update({ liberado_en: new Date().toISOString() }).eq('id', id)
    .select('id,liberado_en').maybeSingle())
  if (!fila) throw new BackendError('El bloqueo ya no puede liberarse. Comprueba su estado y tus permisos.', { tipo: 'acceso' })
  return fila
}
