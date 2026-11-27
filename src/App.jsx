import { lazy, Suspense, useMemo, useState } from 'react'
import BloqueosPanel from './features/blocks/BloqueosPanel.jsx'
import OperadorPanel from './features/blocks/OperadorPanel.jsx'
import { useBloqueos } from './features/blocks/useBloqueos.js'
import { useOperador } from './features/blocks/useOperador.js'
import LineasPanel from './features/map/LineasPanel.jsx'
import { useCatalogo } from './features/map/useCatalogo.js'
import BuscadorPanel from './features/routes/BuscadorPanel.jsx'
import { useBusqueda } from './features/routes/useBusqueda.js'

const PunoMap = lazy(() => import('./features/map/PunoMap.jsx'))
const catalogoVacio = { lineas: [], recorridos: [], paraderos: [], tramos: [] }

export default function App() {
  const [demo, setDemo] = useState(null)
  const [estadoDemo, setEstadoDemo] = useState('inicial')
  const [operadores, setOperadores] = useState(false)

  async function alternarDemo() {
    setOperadores(false)
    if (demo) {
      setDemo(null)
      return
    }
    setEstadoDemo('cargando')
    try {
      setDemo(await import('./lib/demo.js'))
      setEstadoDemo('inicial')
    } catch {
      setEstadoDemo('error')
    }
  }

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-950">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <h1 className="text-xl font-bold tracking-tight">PunoRuta Viva</h1>
          <nav className="flex flex-wrap gap-2" aria-label="Modo y acceso">
            <button type="button" aria-pressed={Boolean(demo)} disabled={estadoDemo === 'cargando'}
              className="rounded-lg border border-slate-500 px-3 py-2 text-sm font-semibold hover:bg-slate-800"
              onClick={alternarDemo}>
              {demo ? 'Salir de demostración' : estadoDemo === 'cargando' ? 'Cargando demostración…' : 'Probar demostración'}
            </button>
            <button type="button" aria-pressed={operadores}
              className="rounded-lg bg-teal-100 px-3 py-2 text-sm font-semibold text-teal-950 hover:bg-teal-200"
              onClick={() => {
                setOperadores(!operadores)
                if (!operadores) requestAnimationFrame(() => document.getElementById('panel-transporte')?.scrollIntoView({ block: 'nearest' }))
              }}>
              {operadores ? 'Volver al buscador' : 'Acceso de operadores'}
            </button>
          </nav>
        </div>
      </header>
      {estadoDemo === 'error' && <p role="alert" className="bg-rose-50 px-4 py-3 text-center text-sm text-rose-900">
        No se pudo cargar la demostración. Vuelve a intentarlo.
      </p>}
      {demo && <p className="border-b border-amber-300 bg-amber-100 px-4 py-3 text-center text-sm font-semibold text-amber-950">
        Demostración local · Recorridos ficticios y operaciones simuladas
      </p>}
      <Explorador key={String(Boolean(demo))} demo={demo} operadores={operadores} />
    </div>
  )
}

function Explorador({ demo, operadores }) {
  const { estado, error, catalogo = catalogoVacio } = useCatalogo(demo)
  const [ocultas, setOcultas] = useState(new Set())
  const [recomendacionId, elegir] = useState(null)
  const [tramoId, setTramoId] = useState(null)
  const [eligiendoTramo, setEligiendoTramo] = useState(false)
  const bloqueos = useBloqueos(demo)
  const operador = useOperador(demo, operadores)
  const autorizado = operadores && operador.acceso.esOperador

  const claveBloqueados = [...new Set(bloqueos.activos.map(({ tramo_id }) => tramo_id))].sort().join(',')
  const bloqueados = useMemo(() => new Set(claveBloqueados.split(',').filter(Boolean)), [claveBloqueados])
  const busqueda = useBusqueda(catalogo, demo, bloqueados)
  const recomendacion = !operadores && bloqueos.estado === 'listo'
    ? busqueda.resultados.find(({ id }) => id === recomendacionId) ?? busqueda.resultados[0]
    : undefined

  const alternar = (id) => setOcultas((actual) => {
    const siguiente = new Set(actual)
    if (siguiente.has(id)) siguiente.delete(id)
    else siguiente.add(id)
    return siguiente
  })

  const tramos = new Map(catalogo.tramos.map((tramo) => [tramo.id, tramo]))
  const recorridos = useMemo(() => catalogo.recorridos.filter(({ linea_id }) => !ocultas.has(linea_id)), [catalogo, ocultas])
  const paraderos = useMemo(() => catalogo.paraderos.filter(({ linea_id }) => !ocultas.has(linea_id)), [catalogo, ocultas])
  const alternarTodas = () => setOcultas(
    ocultas.size === catalogo.lineas.length ? new Set() : new Set(catalogo.lineas.map(({ id }) => id)),
  )
  const modoPunto = operadores ? null : busqueda.eligiendo
  const modoTramo = autorizado && eligiendoTramo
  const vias = {
    tramos, bloqueados, eligiendo: modoTramo, seleccionado: autorizado ? tramoId : null,
    seleccionar: (id) => {
      setTramoId(id)
      setEligiendoTramo(false)
      document.getElementById('titulo-operador')?.scrollIntoView({ block: 'nearest' })
    },
  }

  function alternarTramo() {
    setEligiendoTramo(!eligiendoTramo)
    if (!eligiendoTramo) document.getElementById('mapa-puno')?.scrollIntoView({ block: 'nearest' })
  }

  function exigirOperador(accion) {
    return async (datos) => {
      if (!autorizado) throw new Error('Se requieren permisos de operador.')
      return accion(datos)
    }
  }

  return (
    <main className="mx-auto grid max-w-[100rem] items-start gap-4 p-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:p-6">
      <aside id="panel-transporte" className="order-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:order-1"
        aria-label={operadores ? 'Panel de operadores' : 'Transporte público'}>
        {operadores
          ? <OperadorPanel demo={demo} acceso={operador.acceso} iniciar={operador.iniciar}
              salir={async () => {
                await operador.salir()
                setTramoId(null)
                setEligiendoTramo(false)
              }}
              tramo={tramos.get(tramoId)} eligiendo={modoTramo}
              elegirTramo={alternarTramo} crear={exigirOperador(bloqueos.crear)} />
          : <BuscadorPanel busqueda={busqueda} seleccion={recomendacion} elegir={elegir}
              deshabilitado={estado !== 'listo' || bloqueos.estado !== 'listo'} />}
        {estado === 'cargando' && <p role="status">Cargando catálogo…</p>}
        {estado === 'error' && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-rose-900">{error.message}</p>}
        {!operadores && estado === 'listo' && <LineasPanel lineas={catalogo.lineas} ocultas={ocultas} alternar={alternar} alternarTodas={alternarTodas} />}
        {bloqueos.estado === 'cargando' && <p className="mt-4 text-sm" role="status">Verificando bloqueos activos…</p>}
        {bloqueos.estado === 'error' && <p className="mt-4 text-sm text-rose-800" role="alert">
          No se pudo verificar el estado de las vías. La búsqueda se reanudará al restablecer la conexión.
        </p>}
        {bloqueos.estado === 'listo' && <BloqueosPanel activos={bloqueos.activos} ahora={bloqueos.ahora} tramos={tramos}
          puedeLiberar={autorizado} liberar={exigirOperador(bloqueos.liberar)} />}
      </aside>
      <section id="mapa-puno" aria-label="Mapa interactivo de Puno"
        className="relative isolate order-1 overflow-hidden rounded-xl border border-slate-300 bg-slate-200 lg:sticky lg:top-4 lg:order-2 lg:h-[calc(100dvh-8rem)] lg:min-h-[36rem]">
        {(modoPunto || modoTramo) && <p role="status" className="absolute left-14 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-sm font-semibold shadow">
          {modoTramo ? 'Selecciona un tramo sobre el mapa.' : `Marca el punto de ${modoPunto}.`}
        </p>}
        <Suspense fallback={<p className="p-4" role="status">Cargando mapa…</p>}>
          <PunoMap recorridos={recorridos} paraderos={paraderos}
            busqueda={busqueda} modoPunto={modoPunto} recomendacion={recomendacion} vias={vias} />
        </Suspense>
      </section>
    </main>
  )
}
