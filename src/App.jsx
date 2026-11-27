import { lazy, Suspense, useState } from 'react'
import LineasPanel from './features/map/LineasPanel.jsx'
import { useCatalogo } from './features/map/useCatalogo.js'

const PunoMap = lazy(() => import('./features/map/PunoMap.jsx'))
const catalogoVacio = { lineas: [], recorridos: [], paraderos: [] }

export default function App() {
  const [demo, setDemo] = useState(false)

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-950">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <h1 className="text-xl font-bold tracking-tight">PunoRuta Viva</h1>
          <button type="button" aria-pressed={demo}
            className="rounded-lg border border-slate-500 px-3 py-2 text-sm font-semibold hover:bg-slate-800"
            onClick={() => setDemo(!demo)}>
            {demo ? 'Salir de demostración' : 'Probar demostración'}
          </button>
        </div>
      </header>
      {demo && <p className="border-b border-amber-300 bg-amber-100 px-4 py-3 text-center text-sm font-semibold text-amber-950">
        Demostración local · Recorridos ficticios y operaciones simuladas
      </p>}
      <Explorador key={String(demo)} demo={demo} />
    </div>
  )
}

function Explorador({ demo }) {
  const { estado, error, catalogo = catalogoVacio } = useCatalogo(demo)
  const [ocultas, setOcultas] = useState(new Set())
  const alternar = (id) => setOcultas((actual) => {
    const siguiente = new Set(actual)
    if (siguiente.has(id)) siguiente.delete(id)
    else siguiente.add(id)
    return siguiente
  })

  const colores = new Map(catalogo.lineas.map(({ id, color }) => [id, color]))
  const visibles = (filas) => filas.filter(({ linea_id }) => !ocultas.has(linea_id))
  const paraderos = [...new Map(visibles(catalogo.paraderos).map((fila) => [
    `${fila.linea_id}-${fila.paradero_id}`, fila,
  ])).values()]

  return (
    <main className="mx-auto grid max-w-[100rem] gap-4 p-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:p-6">
      <aside className="order-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:order-1" aria-label="Transporte público">
        {estado === 'cargando' && <p role="status">Cargando catálogo…</p>}
        {estado === 'error' && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-900">{error.message}</p>}
        {estado === 'listo' && <LineasPanel lineas={catalogo.lineas} ocultas={ocultas} alternar={alternar} />}
      </aside>
      <section aria-label="Mapa interactivo de Puno"
        className="isolate order-1 overflow-hidden rounded-xl border border-slate-300 bg-slate-200 lg:order-2 lg:h-[calc(100dvh-8rem)] lg:min-h-[36rem]">
        <Suspense fallback={<p className="p-4" role="status">Cargando mapa…</p>}>
          <PunoMap recorridos={visibles(catalogo.recorridos)} paraderos={paraderos} colores={colores} />
        </Suspense>
      </section>
    </main>
  )
}
