export default function LineasPanel({ lineas, ocultas, alternar, alternarTodas }) {
  return (
    <section aria-labelledby="titulo-lineas">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="titulo-lineas" className="text-lg font-bold">Líneas disponibles</h2>
        <span className="text-sm text-slate-600">{lineas.length}</span>
      </div>
      {lineas.length > 0 && <button type="button" onClick={alternarTodas}
        className="mt-2 text-sm font-semibold text-teal-800 underline">
        {ocultas.size === lineas.length ? 'Mostrar todas' : 'Ocultar todas'}
      </button>}
      {lineas.length === 0 && <p className="mt-3 text-sm text-slate-600">No hay líneas disponibles.</p>}
      <ul className="mt-3 divide-y divide-slate-200">
        {lineas.map((linea) => (
          <li key={linea.id}>
            <label className="flex cursor-pointer items-center gap-3 py-3">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: linea.color }} aria-hidden="true" />
              <span className="min-w-0 grow">
                <span className="block font-semibold">{linea.numero} · {linea.nombre}</span>
                <span className="text-sm capitalize text-slate-600">{linea.tipo}{linea.es_demo ? ' · Ficticia' : ''}</span>
              </span>
              <input type="checkbox" checked={!ocultas.has(linea.id)}
                onChange={() => alternar(linea.id)} className="h-5 w-5 accent-teal-700" />
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}
