import { clienteSupabase, datosBackend } from './backend.js'

export async function iniciarSesion(email, password) {
  const cliente = clienteSupabase()
  const { user } = datosBackend(await cliente.auth.signInWithPassword({ email, password }))
  return user
}

export async function cerrarSesion() {
  datosBackend(await clienteSupabase().auth.signOut({ scope: 'local' }))
}

export function observarSesion(alCambiar) {
  const { data: { subscription } } = clienteSupabase().auth.onAuthStateChange(
    (evento, sesion) => {
      alCambiar(evento, sesion)
    },
  )
  return () => subscription.unsubscribe()
}

export async function consultarPermisosOperador() {
  const cliente = clienteSupabase()
  const respuesta = await cliente.auth.getUser()
  if (respuesta.error?.name === 'AuthSessionMissingError') {
    return { usuario: null, perfil: null, esOperador: false }
  }

  const { user: usuario } = datosBackend(respuesta)
  if (!usuario) return { usuario: null, perfil: null, esOperador: false }

  const perfil = datosBackend(await cliente.from('perfiles')
    .select('usuario_id,rol').eq('usuario_id', usuario.id).maybeSingle())

  return { usuario, perfil, esOperador: perfil?.rol === 'operador' }
}
