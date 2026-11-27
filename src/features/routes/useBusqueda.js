import { useEffect, useMemo, useRef, useState } from 'react'
import { leerTodas } from '../../lib/services/backend.js'
import { consultarParaderosCercanos } from '../../lib/services/transporte.js'
import { distanciaMetros, recomendar } from './recomendaciones.js'

const inicial = { origen: '', destino: '' }
const radio_m = 350
const normalizar = (texto) => texto.trim().toLocaleLowerCase('es-PE').normalize('NFD').replace(/\p{Diacritic}/gu, '')

function resolver(texto, paraderos) {
  const nombre = paraderos.find((paradero) => normalizar(paradero.nombre) === normalizar(texto))
  if (nombre) return nombre.geojson
  const partes = texto.split(',')
  if (partes.length !== 2 || partes.some((parte) => !parte.trim())) return null
  const [lat, lon] = partes.map(Number)
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return { type: 'Point', coordinates: [lon, lat] }
}

export function useBusqueda(catalogo, demo, bloqueados) {
  const [campos, setCampos] = useState(inicial)
  const [eligiendo, setEligiendo] = useState(null)
  const [consulta, setConsulta] = useState({ estado: 'inicial' })
  const abort = useRef(null)
  useEffect(() => () => abort.current?.abort(), [])
  const paraderos = [...new Map(catalogo.paraderos.map(({ paradero }) => [paradero.id, paradero])).values()]
  const puntos = { origen: resolver(campos.origen, paraderos), destino: resolver(campos.destino, paraderos) }

  function cambiar(campo, texto) {
    abort.current?.abort()
    setCampos((actual) => ({ ...actual, [campo]: texto }))
    setConsulta({ estado: 'inicial' })
  }

  function elegirPunto({ lat, lng }) {
    if (!eligiendo) return
    cambiar(eligiendo, `${lat.toFixed(6)}, ${lng.toFixed(6)}`)
    setEligiendo(null)
  }

  async function buscar(evento) {
    evento.preventDefault()
    setEligiendo(null)
    abort.current?.abort()
    if (!puntos.origen || !puntos.destino) {
      setConsulta({ estado: 'error', mensaje: 'Elige un paradero o ingresa coordenadas válidas para ambos puntos.' })
      return
    }
    const control = new AbortController()
    abort.current = control
    setConsulta({ estado: 'cargando' })
    const cercanos = (punto) => demo
      ? paraderos.map((p) => ({ paradero_id: p.id, distancia_m: distanciaMetros(punto.coordinates, p.geojson.coordinates) }))
        .filter((p) => p.distancia_m <= radio_m)
      : leerTodas((pagina) => consultarParaderosCercanos({ punto, radio_m, ...pagina }), control.signal)
    try {
      const [origen, destino] = await Promise.all([cercanos(puntos.origen), cercanos(puntos.destino)])
      if (!control.signal.aborted) setConsulta({ estado: 'listo', origen, destino })
    } catch (error) {
      if (!control.signal.aborted) setConsulta({ estado: 'error', mensaje: error.message })
    }
  }

  const resultados = useMemo(() => consulta.estado === 'listo'
    ? recomendar(catalogo, consulta.origen, consulta.destino, bloqueados) : [], [catalogo, consulta, bloqueados])
  return { campos, cambiar, eligiendo, setEligiendo, elegirPunto, buscar, consulta, paraderos, puntos, resultados }
}
