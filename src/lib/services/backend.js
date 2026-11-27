import { supabase } from '../supabase.js'

export class BackendError extends Error {
  constructor(message, { tipo, code, status, cause } = {}) {
    super(message, { cause })
    this.name = 'BackendError'
    this.tipo = tipo
    this.code = code
    this.status = status
  }
}

export function clienteSupabase() {
  if (!supabase) {
    throw new BackendError('Configura la URL y la clave publicable de Supabase.', { tipo: 'configuracion' })
  }
  return supabase
}

export function datosBackend({ data, error, status }) {
  if (!error) return data

  const { code } = error
  const httpStatus = status ?? error.status
  let tipo = 'servicio'
  let message = 'Supabase no pudo completar la operación.'

  if (['PGRST202', 'PGRST205', '42P01', '42883'].includes(code)) {
    tipo = 'esquema'
    message = 'Falta configurar el esquema de Supabase para esta operación.'
  } else if (code === '42501' || httpStatus === 401 || httpStatus === 403) {
    tipo = 'acceso'
    message = 'La sesión o sus permisos no permiten esta operación.'
  } else if (httpStatus === 0 || error.name === 'AuthRetryableFetchError') {
    tipo = 'conexion'
    message = 'No se pudo conectar con Supabase.'
  }

  throw new BackendError(message, { tipo, code, status: httpStatus, cause: error })
}

export async function leerPagina(consulta, { desde = 0, limite = 200, signal } = {}) {
  const pagina = consulta.range(desde, desde + limite - 1)
  return datosBackend(await (signal ? pagina.abortSignal(signal) : pagina))
}

export async function leerTodas(consulta, signal) {
  const filas = []
  while (true) {
    const pagina = await consulta({ desde: filas.length, signal })
    if (pagina.length === 0) return filas
    filas.push(...pagina)
  }
}
