# PunoRuta Viva

Base frontend en React y Vite para consultar el transporte público urbano de Puno. La vista inicial permite explorar el mapa de la ciudad con los controles de Leaflet.

## Instalación y ejecución

Usa Node.js 24.11 o posterior de la rama 24 y npm. Desde la raíz del proyecto, ejecuta:

```sh
npm ci
npm run dev
```

Abre la URL local que muestra Vite. El mapa requiere acceso a internet para cargar las teselas de OpenStreetMap. En PowerShell, puedes usar `npm.cmd` si la política de ejecución bloquea `npm.ps1`.

## Supabase

El mapa funciona sin Supabase. Para habilitar el cliente compartido, copia `.env.example` a `.env.local` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con los valores del proyecto. Reinicia Vite después de editar el archivo.

Vite expone las variables `VITE_` en el navegador. Usa solo la URL y la clave publicable. Mantén las claves secretas y de servicio en el backend. El módulo `src/lib/supabase.js` exporta `null` cuando falta alguna de las dos variables.

### Verificar la conexión

Una solicitud de lectura a `/auth/v1/settings` con la clave publicable en el encabezado `apikey` permite verificar si Auth responde. Una consulta de solo lectura mediante el cliente compartido permite verificar si la API de datos responde. Usa una tabla expuesta para comprobar permisos de lectura.

- Un error de DNS, TLS o tiempo de espera sin respuesta HTTP indica un problema de conexión.
- Un HTTP 404 con código `PGRST205` indica que PostgREST respondió y que la tabla consultada no aparece en la caché del esquema de la API.
- El código `42501` indica privilegios insuficientes. Las políticas RLS también pueden devolver una lista vacía cuando el rol no puede ver filas.
- Un HTTP 401 requiere revisar el endpoint, la clave y el contexto de autenticación. La raíz `/rest/v1/` puede responder de forma distinta a una consulta de tabla.

Consulta la [referencia de errores de PostgREST](https://supabase.com/docs/guides/api/rest/postgrest-error-codes) y la [guía de Supabase sobre el error 42501](https://supabase.com/kb/troubleshooting/database-api-42501-errors).

## Organización

| Carpeta | Responsabilidad |
| --- | --- |
| `src/features/map/` | Mapa interactivo y futuras capas de recorridos. |
| `src/features/routes/` | Consulta por origen y destino y búsqueda de líneas cercanas. |
| `src/features/blocks/` | Gestión y visualización de bloqueos de vías. |
| `src/lib/services/` | Servicios de transporte, bloqueos, Realtime y autenticación. |

Cada desarrollador puede trabajar en su módulo. `src/App.jsx` compone la interfaz y `src/index.css` carga Tailwind. Coordina allí la incorporación de nuevos módulos y mantén la lógica de cada función dentro de su carpeta.

## Comprobaciones

```sh
npm run lint
npm run build
npm run preview
```

La compilación genera `dist/`. El comando `preview` sirve esa compilación de forma local.

## Base de datos y contratos

La [migración inicial](supabase/migrations/001_initial_schema.sql) define el esquema compartido, los permisos y Realtime. Consulta el [procedimiento de revisión y aplicación](docs/DATABASE.md) y los [contratos de datos](docs/DATA_CONTRACTS.md). El [seed](supabase/seed.sql) contiene únicamente datos ficticios para desarrollo.

Aplica las migraciones `001` y `002` en orden y carga el seed en un entorno de demostración para dibujar los recorridos en el mapa. Si el esquema todavía no está disponible, el mapa base seguirá visible con un aviso. Consulta los [ejemplos de uso de los servicios](docs/SERVICES.md).
