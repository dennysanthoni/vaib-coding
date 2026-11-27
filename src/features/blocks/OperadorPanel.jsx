import { useState } from 'react'

export default function OperadorPanel({ demo, acceso, tramo, eligiendo, elegirTramo, iniciar, salir, crear }) {
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function ejecutar(tarea, confirmacion) {
    setError('')
    setMensaje('')
    setOcupado(true)
    try {
      await tarea()
      setMensaje(confirmacion)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setOcupado(false)
    }
  }

  function autenticar(evento) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    void ejecutar(() => iniciar(campos.get('email').trim(), campos.get('password')), '')
  }

  function registrar(evento) {
    evento.preventDefault()
    const form = evento.currentTarget
    const campos = new FormData(form)
    void ejecutar(async () => {
      await crear({ tramoId: tramo.id, motivo: campos.get('motivo'), minutos: Number(campos.get('minutos')) })
      form.reset()
    }, demo ? 'Bloqueo simulado registrado.' : 'Bloqueo registrado.')
  }

  const campo = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
  const accion = 'w-full rounded-lg bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50'
  return (
    <section aria-labelledby="titulo-operador">
      <h2 id="titulo-operador" className="text-lg font-bold">{demo ? 'Operador simulado' : 'Acceso de operadores'}</h2>
      {acceso.estado === 'cargando' && <p className="mt-3 text-sm" role="status">Verificando sesión y permisos…</p>}
      {acceso.estado === 'error' && <p className="mt-3 text-sm text-rose-800" role="alert">{acceso.error.message}</p>}
      {!acceso.usuario && acceso.estado !== 'cargando' && (demo
        ? <button type="button" onClick={() => void ejecutar(() => iniciar(), '')} className={`mt-4 ${accion}`}>
          Activar operador simulado
        </button>
        : <form onSubmit={autenticar} className="mt-4 space-y-3">
          <label className="block text-sm font-semibold">Correo electrónico
            <input type="email" name="email" required autoComplete="username" className={campo} />
          </label>
          <label className="block text-sm font-semibold">Contraseña
            <input type="password" name="password" required autoComplete="current-password" className={campo} />
          </label>
          <button type="submit" disabled={ocupado} className={accion}>Iniciar sesión</button>
        </form>)}
      {acceso.usuario && (
        <button type="button" disabled={ocupado} onClick={() => void ejecutar(salir, '')}
          className="mt-2 text-sm font-semibold text-teal-800 underline">Cerrar sesión</button>
      )}
      {acceso.usuario && !acceso.esOperador && <p role="status" className="mt-3 text-sm">Esta cuenta no tiene permisos de operador.</p>}
      {acceso.esOperador && (
        <form onSubmit={registrar} className="mt-4 space-y-3">
          <button type="button" aria-pressed={eligiendo} onClick={elegirTramo}
            className="w-full rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800 aria-pressed:bg-teal-100">
            Seleccionar tramo en el mapa
          </button>
          <p className="text-sm text-slate-700" role="status">{tramo?.nombre ?? 'Selecciona una vía del mapa.'}</p>
          <label className="block text-sm font-semibold">Motivo
            <textarea name="motivo" required maxLength={500} rows={3} className={campo} />
          </label>
          <label className="block text-sm font-semibold">Duración en minutos
            <input type="number" name="minutos" required min={1} max={1440} step={1} defaultValue={30} className={campo} />
          </label>
          <button type="submit" disabled={!tramo || ocupado} className={accion}>
            {demo ? 'Registrar bloqueo simulado' : 'Registrar bloqueo'}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
      {mensaje && <p role="status" className="mt-3 text-sm text-teal-800">{mensaje}</p>}
    </section>
  )
}
