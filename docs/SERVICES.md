# Servicios compartidos

Los servicios están en `src/lib/services/` y usan el cliente común de Supabase. Las consultas de colección devuelven arreglos y aceptan `{ desde, limite, signal }`. Los valores predeterminados son 0 y 200. Solicita la siguiente página con `desde + filas.length` mientras necesites más resultados. Un arreglo vacío es una consulta válida. Si una operación falla, se lanza un `BackendError` con `tipo`, `code` y `status` cuando están disponibles. Presenta `message` al usuario y evita publicar `cause` o información de sesión.

## Líneas, recorridos y paraderos

```js
import {
  consultarLineas, obtenerRecorridos, consultarParaderosCercanos,
} from './src/lib/services/transporte.js'

const abort = new AbortController()
const lineas = await consultarLineas({ soloDemo: true, signal: abort.signal })

if (lineas.length) {
  const tramos = await obtenerRecorridos({ lineaId: lineas[0].id, sentido: 'ida' })
  // Cada fila contiene linea, tramo.geojson, sentido, orden e invertido.
}

const paraderos = await consultarParaderosCercanos({
  punto: { type: 'Point', coordinates: [-70.0219, -15.8402] },
  radio_m: 500,
})
// Cada fila incluye paradero_id, nombre, geojson, es_demo y distancia_m.
```

`obtenerRecorridos({ soloDemo: true })` filtra tanto líneas como tramos ficticios. El mapa provisional dibuja esa consulta y muestra los estados de carga, resultado vacío y error. Para GeoJSON, conserva `[longitud, latitud]`. Para Polyline de Leaflet, usa `[latitud, longitud]` y aplica `invertido` al orden de los puntos.

## Sesión y permisos

```js
import {
  iniciarSesion, cerrarSesion, observarSesion, consultarPermisosOperador,
} from './src/lib/services/autenticacion.js'

const dejarDeObservar = observarSesion((evento, sesion) => {
  // Actualiza el estado local sin hacer llamadas a Supabase dentro del callback.
})
await iniciarSesion(email, password)
const { usuario, perfil, esOperador } = await consultarPermisosOperador()
await cerrarSesion()
dejarDeObservar()
```

El servicio consulta Auth y el perfil visible por RLS. Sin sesión o perfil válido, `esOperador` es falso. El valor orienta a la interfaz. Supabase sigue aplicando la autorización de escritura.

## Bloqueos y Realtime

```js
import {
  consultarBloqueosActivos, suscribirCambiosBloqueos,
} from './src/lib/services/bloqueos.js'

async function recargarBloqueos() {
  try {
    const activos = await consultarBloqueosActivos()
    // Actualiza la lista, incluso si activos está vacío.
  } catch (error) {
    mostrarError(error.message)
  }
}

const cancelar = suscribirCambiosBloqueos(
  () => { void recargarBloqueos() },
  {
    alEstado: (estado) => {
      if (estado === 'SUBSCRIBED') void recargarBloqueos()
    },
    alError: (error) => mostrarError(error.message),
  },
)
// Al desmontar el consumidor.
await cancelar()
```

La suscripción usa `INSERT` y `UPDATE` de `public.bloqueos`. La vista `bloqueos_activos` sigue siendo la fuente de vigencia. Para cambios debidos al reloj, programa una recarga al siguiente inicio o vencimiento según los timestamps disponibles. Consulta el [procedimiento de preparación y verificación](DATABASE.md) para habilitar la publicación y comprobar eventos con un operador real.
