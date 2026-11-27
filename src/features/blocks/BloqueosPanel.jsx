import { useState } from 'react'

export default function BloqueosPanel({ activos, ahora, tramos, puedeLiberar, liberar }) {
  const [actuando, setActuando] = useState(null)
  const [error, setError] = useState('')

  async function liberarFila(id) {
    setActuando(id)
    setError('')
    try {
      await liberar(id)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setActuando(null)
    }
  }

  return (
    <section className="mt-6 border-t border-slate-200 pt-5" aria-labelledby="titulo-bloqueos">
      <h2 id="titulo-bloqueos" className="text-lg font-bold">Bloqueos activos</h2>
      {activos.length === 0 && <p className="mt-2 text-sm text-slate-600">No hay bloqueos activos.</p>}
      <ul className="mt-3 space-y-2">
        {activos.map((fila) => (
          <li key={fila.id} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm">
            <strong>{tramos.get(fila.tramo_id)?.nombre ?? 'Tramo bloqueado'}</strong>
            <p className="mt-1 break-words">{fila.motivo}</p>
            <p className="mt-1 font-semibold tabular-nums text-rose-900">Vence en {restante(fila.vence_en, ahora)}</p>
            {puedeLiberar && <button type="button" disabled={actuando !== null}
              onClick={() => void liberarFila(fila.id)} className="mt-2 font-semibold text-rose-900 underline disabled:opacity-50">
              Liberar bloqueo
            </button>}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-rose-900">{error}</p>}
    </section>
  )
}

function restante(vence, ahora) {
  const segundos = Math.max(0, Math.ceil((Date.parse(vence) - ahora) / 1000))
  const minutos = Math.floor(segundos / 60)
  return `${minutos} min ${String(segundos % 60).padStart(2, '0')} s`
}
