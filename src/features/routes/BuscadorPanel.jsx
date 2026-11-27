export default function BuscadorPanel({ busqueda, seleccion, elegir, deshabilitado }) {
  const { campos, cambiar, eligiendo, setEligiendo, buscar, consulta, paraderos } = busqueda
  const resultados = deshabilitado ? [] : busqueda.resultados
  return (
    <section className="mb-6 border-b border-slate-200 pb-6" aria-labelledby="titulo-buscador">
      <h2 id="titulo-buscador" className="text-lg font-bold">Busca un recorrido</h2>
      <p className="mt-1 text-sm text-slate-600">Elige un paradero, ingresa latitud y longitud o marca cada punto en el mapa.</p>
      <form onSubmit={buscar} className="mt-4 space-y-3">
        {['origen', 'destino'].map((campo) => (
          <div key={campo}>
            <label htmlFor={campo} className="text-sm font-semibold capitalize">{campo}</label>
            <div className="mt-1 flex gap-2">
              <input id={campo} list="nombres-paraderos" value={campos[campo]}
                placeholder="Paradero o coordenadas"
                onChange={(evento) => cambiar(campo, evento.target.value)}
                className="min-w-0 grow rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button type="button" aria-label={`Marcar ${campo} en el mapa`}
                aria-pressed={eligiendo === campo}
                onClick={() => {
                  setEligiendo(eligiendo === campo ? null : campo)
                  if (eligiendo !== campo) document.getElementById('mapa-puno')?.scrollIntoView({ block: 'nearest' })
                }}
                className="rounded-lg border border-teal-700 px-3 text-sm font-semibold text-teal-800 aria-pressed:bg-teal-100">
                Mapa
              </button>
            </div>
          </div>
        ))}
        <datalist id="nombres-paraderos">
          {paraderos.map((paradero) => <option key={paradero.id} value={paradero.nombre} />)}
        </datalist>
        <button type="submit" disabled={deshabilitado || consulta.estado === 'cargando'}
          className="w-full rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
          {consulta.estado === 'cargando' ? 'Buscando…' : 'Buscar líneas'}
        </button>
      </form>
      {consulta.estado === 'error' && <p className="mt-3 text-sm text-rose-800" role="alert">{consulta.mensaje}</p>}
      {!deshabilitado && consulta.estado === 'listo' && !resultados.length && (
        <p className="mt-3 text-sm text-slate-700" role="status">No hay un recorrido directo disponible entre estos puntos.</p>
      )}
      {resultados.length > 0 && (
        <ul className="mt-4 space-y-2" aria-label="Recorridos disponibles">
          {resultados.map((fila) => (
            <li key={fila.id}>
              <button type="button" aria-pressed={seleccion?.id === fila.id} onClick={() => elegir(fila.id)}
                className="w-full rounded-lg border border-slate-200 p-3 text-left text-sm aria-pressed:border-teal-700 aria-pressed:bg-teal-50">
                <strong style={{ borderColor: fila.linea.color }} className="block border-l-4 pl-2">
                  {fila.linea.numero} · {fila.linea.nombre} · {fila.sentido}
                </strong>
                <span className="mt-2 block">Sube en {fila.abordaje.paradero.nombre} ({Math.round(fila.abordaje.distancia_m)} m)</span>
                <span className="block">Baja en {fila.descenso.paradero.nombre} ({Math.round(fila.descenso.distancia_m)} m)</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
