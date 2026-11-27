import PunoMap from './features/map/PunoMap.jsx'

export default function App() {
  return (
    <div className="min-h-dvh bg-slate-100 text-slate-950">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-8">
          <p className="text-lg font-semibold tracking-tight">PunoRuta Viva</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Mapa de Puno</h1>
        <div
          role="region"
          aria-label="Mapa interactivo de Puno"
          className="isolate mt-4 overflow-hidden rounded-xl border border-slate-300 bg-slate-200"
        >
          <PunoMap />
        </div>
      </main>
    </div>
  )
}
