# Contratos de datos compartidos

Los identificadores UUID se representan como cadenas. Las fechas `timestamptz` se intercambian como cadenas ISO 8601 con zona horaria. Los objetos GeoJSON usan WGS 84 y orden `[longitud, latitud]`. Pasa GeoJSON directamente a `L.geoJSON`. Para `L.marker` o `L.polyline`, convierte explícitamente a `[latitud, longitud]`.

## F01 · Recorridos

| Fuente | Campos consumidos |
| --- | --- |
| `lineas` | `id`, `numero` (texto, conserva ceros iniciales), `nombre`, `color` (`#RRGGBB`), `tipo` (`combi\|micro`), `es_demo`. |
| `linea_tramos` | `linea_id`, `sentido` (`ida\|vuelta`), `orden` (entero positivo), `tramo_id`, `invertido` (booleano). |
| `tramos` | `id`, `nombre`, `geojson` (geometría LineString), `es_demo`. |
| `linea_paraderos` | `linea_id`, `sentido`, `orden`, `paradero_id`. |
| `paraderos` | `id`, `nombre`, `geojson` (geometría Point), `es_demo`. |

Agrupa por línea y sentido y ordena los tramos por `orden`. Invierte las coordenadas cuando `invertido` sea verdadero. Marca como afectado cada tramo cuyo identificador aparezca en `bloqueos_activos`.

## F02 · Origen y destino

La entrada compartida es `{ origen, destino, radio_m }`, con `origen` y `destino` como geometrías GeoJSON Point y `radio_m` como número positivo en metros. Para cada punto, el servicio `consultarParaderosCercanos({ punto, radio_m })` llama a `paraderos_cercanos` y devuelve `{ paradero_id, nombre, geojson, es_demo, distancia_m }` por fila, ordenada por distancia y UUID. La RPC usa `ST_DWithin` y `ST_Distance` sobre geography, con distancias en metros.

Una coincidencia directa contiene `{ linea_id, sentido, abordaje, descenso }`. Cada punto contiene `{ paradero_id, orden, distancia_m }`. El abordaje debe preceder al descenso dentro de la misma línea y sentido. Conserva el orden al evaluar paraderos repetidos. Una lista vacía significa que no se encontraron coincidencias dentro del radio. F02 combina los resultados de cercanía con `linea_paraderos` y comprueba sus tramos contra `bloqueos_activos` antes de recomendar.

## F03 · Bloqueos

- **Lectura** mediante `bloqueos_activos` para el estado vigente, o `bloqueos` para historial y cierres programados. Campos `id`, `tramo_id`, `motivo`, `inicia_en`, `vence_en`, `liberado_en` (fecha o nulo), `creado_en` y `es_demo`.
- **Creación** mediante `insert` en `bloqueos` con `{ tramo_id, motivo, vence_en, inicia_en? }`. El valor por defecto de `inicia_en` se toma del reloj de PostgreSQL.
- **Liberación** mediante `update({ liberado_en: new Date().toISOString() }).eq('id', id).select('id, liberado_en')`. PostgreSQL sustituye el valor enviado por su propio timestamp. Una actualización sin filas requiere volver a consultar el estado o verificar el rol.
- **Perfil propio** mediante `perfiles`, con `{ usuario_id, rol }`. `rol` admite `usuario` y `operador`. Cuando no hay perfil se deniega la escritura.
- **Eventos** mediante Postgres Changes para `public.bloqueos`. Usa `INSERT` y `UPDATE` para invalidar y recargar el estado. La vista es la fuente de vigencia, incluidos los cambios de estado por el paso del tiempo.

Los datos con `es_demo = true` son ficticios.
