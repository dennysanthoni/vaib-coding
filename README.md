# PunoRuta Viva

Base frontend en React y Vite para consultar el transporte público urbano de Puno. La aplicación muestra recorridos y paraderos, recomienda viajes directos y permite gestionar bloqueos temporales.

## Instalación y ejecución

Cada integrante necesita acceso al repositorio, Git, Node.js 24.11 o posterior de la rama 24 y npm.

```sh
git clone https://github.com/dennysanthoni/vaib-coding.git
cd vaib-coding
npm ci
cp .env.example .env.local
```

En PowerShell, usa `Copy-Item .env.example .env.local` para copiar la plantilla y `npm.cmd` si la política del sistema bloquea `npm.ps1`. Completa las variables y ejecuta `npm run dev`. Abre la URL que imprime Vite. Las teselas de OpenStreetMap requieren acceso a internet.

## Variables de entorno

| Variable | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto Supabase. Cópiala del diálogo **Connect** del proyecto. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave publicable del mismo proyecto. Cópiala de **Settings → API Keys**. |

Usa `.env.local` para desarrollo y configura las variables equivalentes en Vercel. Reinicia Vite después de editar el archivo local. Las variables `VITE_` son visibles en el navegador. Reserva las claves secretas y de servicio para el backend. El mapa base sigue disponible cuando falta la configuración y muestra el estado de la consulta de demostración.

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
| `src/features/map/` | Mapa interactivo, recorridos y paraderos. |
| `src/features/routes/` | Consulta por origen y destino y búsqueda de líneas cercanas. |
| `src/features/blocks/` | Gestión y visualización de bloqueos de vías. |
| `src/lib/services/` | Servicios de transporte, bloqueos, Realtime y autenticación. |

Cada desarrollador puede trabajar en su módulo. `src/App.jsx` compone la interfaz y `src/index.css` carga Tailwind. Coordina allí la incorporación de nuevos módulos y mantén la lógica de cada función dentro de su carpeta.


## Probar la aplicación

Abre **Probar demostración** para usar el mismo catálogo ficticio que `supabase/seed.sql`. La aplicación empieza en modo conectado a Supabase y solo entra en demostración cuando lo eliges. En demostración, los cambios se guardan en memoria hasta salir del modo o recargar. La cuenta de operador simulada y sus operaciones no se envían a Supabase.

1. Pulsa **Ocultar todas** y activa la línea **01** o **20** para inspeccionar su recorrido y paraderos.
2. Busca de **Mercado Bellavista** a **Universidad Nacional del Altiplano**. Con el bloqueo inicial queda disponible la línea **01**. En **Acceso de operadores**, activa el operador simulado y libera el bloqueo para ver también **05**, **09** y **19**.
3. Prueba de **Mercado Bellavista** a **Terminal Terrestre** para comparar alternativas, o de **Mercado Laykakota** a **Mercado Central** para probar el sentido de vuelta.
4. Marca un tramo desde el panel de operadores y registra un bloqueo de un minuto. Verifica el tramo rojo, el tiempo restante y la liberación al vencer o al pulsar **Liberar bloqueo**.

El catálogo incluye 20 líneas ficticias con 10 a 20 paraderos por línea y ambos sentidos. Las geometrías siguen calles de doble sentido cartografiadas en Puno, con referencias como Plaza de Armas, Alto Puno, Chejoña y Chulluni. Los nombres de lugares refieren a puntos próximos en la vía. Las geometrías derivan de [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), bajo licencia ODbL. El uso del catálogo se limita a demostración.

En modo conectado, Auth y RLS controlan la escritura. Los bloqueos vigentes se actualizan mediante Realtime y el cliente consulta la vista periódicamente para recuperar eventos perdidos y detectar inicios programados. Un cierre vencido deja de afectar búsquedas sin eliminar su registro histórico.

Las recomendaciones directas respetan el orden de los paraderos por sentido. Cuando los puntos de abordaje y descenso delimitan de forma inequívoca una secuencia continua de tramos, el mapa destaca esa secuencia y solo comprueba sus bloqueos. Si la geometría no permite delimitarla, se destaca y comprueba el sentido completo para evitar recomendar un recorrido posiblemente afectado.

## Comprobaciones

```sh
npm run lint
npm run build
npm run preview
```

La compilación genera `dist/`. El comando `preview` sirve esa compilación de forma local.

## Base de datos y contratos

La [migración inicial](supabase/migrations/001_initial_schema.sql) define el esquema compartido, los permisos y Realtime. Consulta el [procedimiento de revisión y aplicación](docs/DATABASE.md) y los [contratos de datos](docs/DATA_CONTRACTS.md). El [seed](supabase/seed.sql) contiene únicamente datos ficticios para desarrollo. El modo local usa `src/lib/catalogo-demo.json`. Después de editarlo, ejecuta `node scripts/generar-seed-demo.mjs` para regenerar `supabase/seed.sql`. Usa `node scripts/generar-seed-demo.mjs --check` para verificar la sincronización.

Aplica las migraciones `001` y `002` en orden. Para probar contra Supabase con datos ficticios, carga el seed en un entorno de demostración. Si el esquema todavía no está disponible, el mapa base seguirá visible con un aviso. Consulta los [ejemplos de uso de los servicios](docs/SERVICES.md).

## Funcionalidades acordadas

| Funcionalidad | Requisitos |
| --- | --- |
| F01 · Visualización | Mostrar los recorridos de combis y micros por número y color, usando tramos ordenados por sentido y los paraderos asociados. |
| F02 · Consulta | Recibir origen y destino, buscar paraderos cercanos e identificar líneas directas con puntos de abordaje y descenso en el orden de viaje. |
| F03 · Bloqueos | Permitir a operadores autorizados registrar y liberar bloqueos temporales. Un bloqueo afecta a todas las líneas del tramo y pierde vigencia al vencer. Los cambios se notifican mediante Realtime. |

Los módulos comparten los [contratos de datos](docs/DATA_CONTRACTS.md) y los [servicios de transporte, autenticación, bloqueos y Realtime](docs/SERVICES.md).

## Despliegue

Sigue la [guía de despliegue en Vercel](docs/VERCEL.md) para preparar Supabase, importar el repositorio, configurar el entorno y validar la versión desplegada.
