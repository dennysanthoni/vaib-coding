# PunoRuta Viva — Plan de Desarrollo por Fases y Funcionalidades (v2)

> **Documentos base:** [`propuesta_detallada_punoruta_viva.md`](./propuesta_detallada_punoruta_viva.md) y [`bases.txt`](./bases.txt) (*LA COPA SISTEMAS 2026 — UNAP*)  
> **Enfoque de ejecución:** **MVP primero, listo para desplegar en GitHub + Vercel + BD portable (`SQLite` local $\rightarrow$ `PostgreSQL / Supabase`)**, aplicando las reglas reales de Puno: **cualquier esquina de ruta es paradero**, **20 rutas simuladas de combis (Ida y Vuelta) alineadas a OSM**, **tarifas fijas** (`S/ 1.50`, `S/ 1.00`, `S/ 0.50`) y **búsqueda dual (GPS en Origen + Autocompletado normalizado / clic en mapa en Destino)**.

---

## 1. Stack Tecnológico Recomendado (Verificado en el Entorno)

### 1.1 Pipeline de Datos Geográficos OSM (Fase 0)
- **Python 3.13 + OSMnx 2.0.6 + NetworkX 3.5 + GeoPandas 1.1.1 + Shapely 2.1.2** *(ya instalados en el equipo)*.
- **Función:** Descarga del grafo vial real de Puno (`drive`), limpieza y normalización de calles/esquinas para el buscador de Destino, y generación determinística de **20 rutas simuladas (`Ida` y `Vuelta`)** respetando calles de un solo sentido (`oneway`) de OpenStreetMap.

### 1.2 Backend y Base de Datos (`SQLite` local $\rightarrow$ `PostgreSQL / Supabase`)
- **FastAPI 0.115.0 + SQLAlchemy 2.0.35 + Pydantic 2.14.0 + Uvicorn** *(ya instalados)*.
- **Estrategia de portabilidad SQLite $\leftrightarrow$ PostgreSQL (Supabase):**
  - El backend se conecta mediante `DATABASE_URL` (por defecto `sqlite:///./backend/punoruta.db`).
  - Se evitan tipos exclusivos de SQLite o SQL no estándar para que migrar a **Supabase** consista únicamente en cambiar `DATABASE_URL` a `postgresql://...` (o cargar `supabase_schema.sql`).
  - **Tablas portables del MVP:**
    1. `fare_profiles` (`id`, `label`, `amount_pen`) $\rightarrow$ Adulto `1.50`, Universitario `1.00`, Escolar `0.50`.
    2. `combi_lines` (`id`, `code`, `name`, `color`, `description`).
    3. `osm_corners` (`id`, `osm_node_id`, `label`, `normalized_text`, `zone`, `lat`, `lng`).
    4. `line_route_corners` (`id`, `line_id`, `direction` [`ida`|`vuelta`], `seq`, `corner_id`, `segment_dist_m`, `segment_time_min`, `geometry_json`).
    5. `incidents` (`id`, `title`, `category`, `trust_level` [`ciudadano`|`oficial`], `status` [`activo`|`descartado`], `target_type` [`corner`|`segment`], `target_id`, `lat`, `lng`, `penalty_factor`, `blocked`, `created_at`).
- **Estrategia de resiliencia para el despliegue en Vercel:**
  - Como Vercel es serverless (no mantiene archivos `.db` de SQLite locales entre invocaciones), el frontend en React usará un **repositorio desacoplado (`dataAdapter`)** con 3 modos automáticos según variables de entorno:
    1. **Modo Supabase (Producción definitiva):** lee y escribe vía `@supabase/supabase-js` cuando existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
    2. **Modo Local FastAPI + SQLite:** consume `http://localhost:8000/api/*` durante las pruebas locales contra `punoruta.db`.
    3. **Modo Demo Serverless en Vercel (respaldo inmediato):** carga la semilla OSM generada en Fase 0 (`puno_network.json` + `puno_search_index.json`) y persiste incidencias en `localStorage`, garantizando que la **URL publicada en Vercel (15% del puntaje)** funcione sin fallos aunque aún no se haya activado la instancia de Supabase.

### 1.3 Frontend + Mapa + IA (Despliegue en Vercel)
- **React + Vite + Tailwind CSS + Leaflet (OpenStreetMap)**
- **Groq API:** `llama-3.3-70b-versatile` o `llama-3.1-8b-instant` vía `.env.local` (`VITE_GROQ_API_KEY`) en desarrollo local y endpoint serverless `/api/groq.js` en Vercel (`GROQ_API_KEY` privada), con parser local de respaldo si no hubiera conexión/key.

---

## 2. Estructura Objetivo del Proyecto

```text
punoruta-viva/
├── scripts/
│   └── build_puno_osm.py          # Fase 0: OSMnx -> esquinas normalizadas + 20 rutas Ida/Vuelta + SQLite seed
├── backend/
│   ├── app/
│   │   ├── main.py                # API FastAPI (líneas, esquinas, tarifas, incidencias CRUD + validar/descartar)
│   │   ├── database.py            # SQLAlchemy engine (sqlite:/// ahora -> postgresql:// Supabase luego)
│   │   ├── models.py              # Modelos portables SQLite/PostgreSQL
│   │   └── schemas.py             # Esquemas Pydantic
│   ├── schema_supabase.sql        # DDL equivalente listo para ejecutar en Supabase SQL Editor
│   └── seed_sqlite.py             # Carga inicial de 20 líneas, esquinas OSM y 3 tarifas fijas
├── api/
│   └── groq.js                    # Serverless function Vercel para proteger GROQ_API_KEY en producción
├── src/
│   ├── data/
│   │   ├── puno_network.json      # Exportado por build_puno_osm.py (20 líneas Ida/Vuelta + polilíneas OSM)
│   │   └── puno_search_index.json # Índice normalizado de esquinas/calles/lugares para autocompletado
│   ├── engine/
│   │   ├── geo.js                 # Haversine, proyección a esquina/tramo más cercano, radio 350 m
│   │   ├── dijkstraRouter.js      # Grafo dirigido de esquinas, tarifa fija por abordaje, fallback cercano
│   │   └── kpiCalculator.js       # Fluidez vial (%) y minutos ahorrados reales por desvío
│   ├── services/
│   │   ├── dataAdapter.js         # Abstracción Supabase / FastAPI-SQLite / LocalStorage fallback
│   │   └── groqClient.js          # Cliente Groq API + validación estricta JSON + respaldo offline
│   ├── components/
│   │   ├── TopBar.jsx             # Perfil Ciudadano/Autoridad, selector de tarifa, KPIs y ajustes Groq
│   │   ├── PunoMap.jsx            # Leaflet + OSM, 20 capas Ida/Vuelta, clic origen/destino e incidencias
│   │   ├── SearchInputs.jsx       # Entrada 1 (Botón GPS + respaldo) y Entrada 2 (Autocompletado OSM + clic mapa)
│   │   ├── RouteDetails.jsx       # Guía paso a paso (caminata a esquina + combi + sentido + pasajes)
│   │   ├── IncidentPanel.jsx      # Reporte ciudadano + Validar/Descartar/Alerta Oficial (Autoridad)
│   │   └── GroqAssistant.jsx      # Chat natural + chips rápidos + ejecución automática en Dijkstra
│   └── App.jsx
├── .env.example
├── .gitignore
└── VIBE_CODING.md                 # Bitácora oficial de prompts, skills y decisiones IA (Base XI: 15%)
```

---

## 3. Plan de Desarrollo por Fases (MVP Primero + Cronograma de Concurso)

### Fase 0 — Extracción OSM con Python, Normalización y Semilla SQLite (Prioridad 1)
**Objetivo:** Generar la red vial real de Puno, el índice limpio para autocompletado, las **20 líneas simuladas (Ida y Vuelta)** y la base SQLite inicial.

| Tarea | Descripción técnica | Entregable / Criterio de aceptación |
|-------|---------------------|-------------------------------------|
| **0.1** | Script `build_puno_osm.py` con `OSMnx` para descargar el grafo vial dirigido de Puno urbano (`[-15.888, -70.068]` a `[-15.792, -69.982]`). | Grafo en caché/memoria con nodos e intersecciones (`esquinas`) y geometrías reales de calles. |
| **0.2** | Limpieza y normalización de calles e intersecciones (`Av.`, `Jr.`, tildes, alias conocidos como `UNA Puno`, `Plaza Mayor`, `Mercado Central`, `Terminal`, `Puerto`, `Salcedo`, `Alto Puno`, `Hospital`). | `puno_search_index.json` optimizado para autocompletado instantáneo de Destino. |
| **0.3** | Definición de **20 líneas simuladas de combis** (`L01`–`L20`) conectando zonas de Puno mediante `nx.shortest_path` sobre el grafo OSM dirigido para **Ida** y **Vuelta**. | `puno_network.json` con ~20 líneas, esquinas ordenadas y polilíneas reales alineadas a Leaflet OSM. |
| **0.4** | Crear esquema SQLAlchemy + `seed_sqlite.py` + `schema_supabase.sql` cargando tarifas (`1.50`, `1.00`, `0.50`), líneas y esquinas en `punoruta.db`. | Base `SQLite` generada y verificada con `sqlite3`; script SQL listo para PostgreSQL en Supabase. |

---

### Fase 1 — MVP Core: Mapa Leaflet + Búsqueda Dual + Dijkstra en Esquinas + Incidencias (Prioridad 1)
**Objetivo:** Tener la aplicación funcional end-to-end demostrable en local y lista para subir a Vercel.

| Tarea | Módulos | Descripción | Criterio de salida |
|-------|---------|-------------|--------------------|
| **1.1** | Base | Inicializar proyecto Vite + React + Tailwind + Leaflet + repositorio GitHub limpio. | Primeros commits limpios; mapa centrado en Puno con tiles OSM. |
| **1.2** | **M1** | Renderizar en `PunoMap.jsx` las **20 líneas** con colores diferenciados, filtro por línea (ej. mostrar activas/seleccionadas para no saturar visualmente) y conmutador `Ida` / `Vuelta` / `Ambos`. | Todas las rutas siguen las calles reales de OSM; al cambiar entre Ida y Vuelta se observan sentidos viales reales. |
| **1.3** | **M2** | Construir `SearchInputs.jsx` con **dos entradas claras**:<br>1) **Origen:** botón de **Geolocalización GPS** (`Mi ubicación actual`) + indicador si el usuario está fuera de Puno con botón rápido para fijar origen en mapa o elegir punto de prueba en Puno.<br>2) **Destino:** input con **autocompletado normalizado OSM** + botón para marcar clic en mapa Leaflet. | Ambas entradas funcionan de forma intuitiva en desktop y móvil. |
| **1.4** | **M2** | Implementar `dijkstraRouter.js` con regla **"cualquier esquina de ruta = paradero"**:<br>- Conectar Origen y Destino con esquinas de ruta dentro de `350 m`; si no hay ninguna combi cercana, conectar automáticamente con las `K=3` esquinas más cercanas.<br>- Trasbordo entre líneas en esquinas compartidas o caminables ($\le 120\text{ m}$).<br>- Cálculo de pasaje fijo (**Adulto S/ 1.50**, **Universitario S/ 1.00**, **Escolar S/ 0.50**) por cada combi abordada, y toggle *Más rápida* vs *Más económica (menos trasbordos)*. | Al trazar ruta, dibuja caminata punteada hasta esquina de abordaje, combi sólida alineada a OSM y caminata final; muestra tarifa exacta sin costo por tramo. |
| **1.5** | **M3** | Implementar backend `FastAPI + SQLite` (`/api/lines`, `/api/incidents`) + `dataAdapter.js` con fallback a `localStorage` para Vercel. Flujo `Modo Ciudadano` (reporte ámbar `×1.65`) y `Modo Autoridad Municipal` (**Alerta Oficial** bloqueo/`×3.5`, **Validar**, **Descartar**) con recálculo inmediato de ruta. | Bloquear una esquina o avenida como Autoridad desvía al instante la ruta dibujada en el mapa. |

---

### Fase 2 — MVP Completo: Asistente Groq API + KPIs + Publicación (Prioridad 1)
**Objetivo:** Completar los 5 módulos de la ficha, conectar Groq API y publicar URL en Vercel para el concurso.

| Tarea | Módulos | Descripción | Criterio de salida |
|-------|---------|-------------|--------------------|
| **2.1** | **M4** | Implementar `groqClient.js` + `/api/groq.js` (Vercel) con soporte para `VITE_GROQ_API_KEY` en local y fallback por coincidencia normalizada si falta key. | Consultas en lenguaje natural rellenan Origen/Destino/Tarifa/Preferencia y ejecutan Dijkstra automáticamente. |
| **2.2** | **M4** | Crear `GroqAssistant.jsx` con barra de consulta y 3–4 **chips rápidos** orientados a Puno (ej. *"UNA a Terminal evitando tráfico"*, *"Plaza a Salcedo escolar 1 pasaje"*). | Respuesta contextual breve alineada 100% a los resultados calculados por Dijkstra. |
| **2.3** | **M5** | Implementar `kpiCalculator.js` y `TopBar.jsx` compacto: **Semáforo de fluidez** (`Fluido` / `Moderado` / `Crítico`), contadores **Oficial vs Ciudadano**, **minutos ahorrados por desvío** y botón **Restablecer tráfico normal**. | Indicadores actualizan reactivamente ante cada cambio de incidencias. |
| **2.4** | Concurso | Pruebas automatizadas del motor Dijkstra (tarifas `1.50`/`1.00`/`0.50`, Ida/Vuelta, esquina más cercana, desvíos), redacción de `VIBE_CODING.md` y despliegue en **Vercel** + push final a **GitHub**. | URL pública en Vercel operativa y verificada en vivo. |

---

### Fase 3 — Migración Backend a Supabase (PostgreSQL) y Mejoras Post-MVP
**Objetivo:** Activar persistencia multiusuario en la nube cuando se conecten las credenciales de Supabase.

| Tarea | Descripción | Criterio de salida |
|-------|-------------|--------------------|
| **3.1** | Ejecutar `backend/schema_supabase.sql` en el proyecto **Supabase** e importar las 20 líneas, esquinas OSM y tarifas. | Tablas pobladas en PostgreSQL de Supabase. |
| **3.2** | Activar lectura/escritura directa en `dataAdapter.js` con `@supabase/supabase-js` (o conectar FastAPI con `DATABASE_URL` apuntando a Supabase PostgreSQL) usando variables `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. | Reportes ciudadanos y alertas municipales compartidos en tiempo real entre distintos dispositivos. |
| **3.3** | Mejoras opcionales post-concurso: trazado peatonal calle a calle vía OSRM `foot`, autenticación municipal real (Supabase Auth) y editor gráfico de nuevas rutas. | Plataforma lista para operación piloto real. |

---

## 4. Plan de Desarrollo Detallado por Funcionalidades (`M1` a `M5`)

| Módulo | ID | Funcionalidad | Detalle clave de implementación | Verificación |
|--------|----|---------------|----------------------------------|--------------|
| **M1** | `F1.1` | Mapa Leaflet OSM Puno | Centro `[-15.8402, -70.0219]`, zoom `14`, `maxBounds` en Puno, atribución OSM. | Tiles cargan correctamente en el área urbana. |
| **M1** | `F1.2` | 20 rutas simuladas Ida/Vuelta | `puno_network.json` generado con Python+OSMnx; visualización filtrable por línea y sentido (`Ida` / `Vuelta` / `Ambos`). | Las 20 rutas siguen calles reales y muestran diferencias direccionales. |
| **M1** | `F1.3` | Inspección de esquinas | Clicar cualquier esquina de la red muestra qué líneas pasan por esa esquina y en qué sentido. | No existen "paraderos fijos" exclusivos; toda esquina de ruta es seleccionable. |
| **M2** | `F2.1` | Entrada Origen (GPS + respaldo) | Botón `Mi ubicación GPS` (`navigator.geolocation`). Si está fuera del bounding box de Puno o sin permiso, permite elegir un punto en el mapa o esquina rápida de Puno. | Funciona tanto en Puno con GPS real como en demostración desde escritorio. |
| **M2** | `F2.2` | Entrada Destino (Autocompletado OSM + mapa) | Input con búsqueda difusa/normalizada sobre `puno_search_index.json` (calles, cruces, barrios, hitos) sincronizado con clic en Leaflet. | Escribir `"mercado"`, `"una"`, `"salcedo"` o `"jr lima"` sugiere coincidencias limpias al instante. |
| **M2** | `F2.3` | Motor Dijkstra en esquinas + fallback cercano | Grafo dirigido de estados `(corner_id, line_id, direction)`. Radio `350 m` para abordar/bajar; si no hay combi dentro de `350 m`, enlaza automáticamente a las `K=3` esquinas de ruta más cercanas. | Puntos alejados trazan caminata punteada al acceso más próximo sin arrojar error. |
| **M2** | `F2.4` | Tarifas fijas y modo rápido/económico | Selector de tarifa (`Adulto S/ 1.50`, `Universitario S/ 1.00`, `Escolar S/ 0.50`). Cada combi abordada suma `1 × tarifa`. Modo `Más económica` penaliza fuertemente trasbordos. | Ruta en 1 combi larga cuesta 1 pasaje; ruta con 1 trasbordo cuesta 2 pasajes. |
| **M3** | `F3.1` | Roles unificados (`Ciudadano` / `Autoridad`) | Selector superior en la misma vista; guarda/lee incidencias vía `dataAdapter.js` (SQLite local / Supabase / fallback local). | Cambio de rol inmediato sin perder la ruta consultada. |
| **M3** | `F3.2` | Reportes Ciudadanos y Alertas Oficiales | Ciudadano crea reporte ámbar (`×1.65`); Autoridad emite Alerta Oficial (`blocked` o `×3.5`), **Valida** o **Descarta**. | Cada acción dispara recálculo automático de Dijkstra y KPIs. |
| **M4** | `F4.1` | Asistente Groq API + JSON validado | Envía consulta + zonas/esquinas clave + incidencias activas; recibe JSON estructurado; aplica Origen/Destino y ejecuta Dijkstra sin inventar líneas. | Consulta en lenguaje natural dibuja la ruta verificada en Leaflet. |
| **M5** | `F5.1` | Semáforo vial, contadores y ahorro real | Fluidez calculada sobre segmentos afectados, conteo Oficial vs Ciudadano, minutos ahorrados reales por desvío y botón `Restablecer tráfico normal`. | KPIs cambian reactivamente con cada incidencia. |

---

## 5. Checklist de Preparación Pre-Código (Siguiente Paso)

Cuando indiques **"empezamos"**, la secuencia óptima de ejecución es:
1. **Fase 0 (Python):** Crear y ejecutar `scripts/build_puno_osm.py` para extraer la red vial real de Puno con `OSMnx`, normalizar esquinas/calles y generar las **20 líneas simuladas (Ida y Vuelta)** + `punoruta.db` (`SQLite`) + `schema_supabase.sql`.
2. **Fase 1 (MVP Core):** Levantar frontend `React + Vite + Tailwind + Leaflet` (y `FastAPI + SQLite` en local) con las 20 rutas, las 2 entradas (GPS + Autocompletado/Mapa), tarifas `1.50 / 1.00 / 0.50`, Dijkstra en esquinas y gestión de incidencias.
3. **Fase 2 (IA + Deploy):** Conectar Groq API (`/api/groq.js` + `.env.local`), agregar KPIs, completar `VIBE_CODING.md`, hacer commits en **GitHub** y publicar en **Vercel** (listo para conectar **Supabase PostgreSQL** con un cambio de configuración).
