# PunoRuta Viva — Plataforma Inteligente de Combis y Alertas Viales en Puno

Plataforma web de transporte urbano para la ciudad de Puno (**LA COPA SISTEMAS 2026 — UNAP**), construida sobre **React + Vite + Tailwind CSS + Leaflet (OpenStreetMap)**, motor de ruteo **Dijkstra** sobre esquinas reales, asistente conversacional con **Groq API** y backend portable **FastAPI + SQLite $\rightarrow$ PostgreSQL (Supabase)** para despliegue en **Vercel**.

---

## Características principales

- **Mapa Leaflet recortado exclusivamente a Puno:** `maxBounds` estricto y máscara visual sobre el perímetro urbano de Puno.
- **20 Combis simuladas con 40 rutas (Ida y Vuelta) alineadas a OSM:** Cada entidad combi (`L01`–`L20`) posee 2 rutas dirigidas entre sus dos puntos extremos (ej. `Combi 01: Barrio San José ↔ Barrio La Rinconada`), siguiendo curvas y calles reales de OpenStreetMap (`480` esquinas únicas y `282` destinos normalizados).
- **Cualquier esquina es paradero:** Cualquier intersección de la ruta sirve para abordar, descender o hacer trasbordo; si no pasa combi dentro de `350 m`, el motor enlaza la **esquina de ruta más cercana**.
- **Tarifas fijas (solo combis, sin costo por tramo):** Adulto `S/ 1.50`, Universitario `S/ 1.00`, Escolar `S/ 0.50` por cada combi abordada.
- **Búsqueda dual:** Botón de **Geolocalización GPS** en Origen (con respaldo de clic en mapa) + **Autocompletado normalizado OSM** y clic directo en Destino.
- **Flujo separado Ciudadano (`/`) vs. Autoridad (`/admin`):**
  - En `/`: consulta libre de rutas, asistente **Groq IA**, KPIs urbanos y envío de **Reportes Ciudadanos** (ámbar).
  - En `/admin`: login exclusivo de Autoridad Municipal (`autoridad_puno` / `puno2026`) para emitir **Alertas Oficiales**, **Validar** o **Descartar** reportes ciudadanos y forzar desvíos automáticos.

---

## Ejecución local

### 1. Frontend (React + Vite)
```bash
npm install
npm run dev
```
Abre `http://localhost:5173` (vista ciudadana) y `http://localhost:5173/admin` (acceso de autoridad).

### 2. Backend local (FastAPI + SQLite)
```bash
python scripts/build_puno_osm.py   # Opcional: regenera JSON desde OSRM/OSM
python backend/seed_sqlite.py      # Crea y puebla backend/punoruta.db
uvicorn backend.app.main:app --reload --port 8000
```

### 3. Pruebas automatizadas del motor Dijkstra y build
```bash
npm run test:engine
npm run build
```

---

## Despliegue en Vercel y Migración a Supabase (PostgreSQL)

1. Copia `.env.example` a `.env.local` y agrega tu `VITE_GROQ_API_KEY` para pruebas locales.
2. En **Vercel**, configura `GROQ_API_KEY` (usada por el endpoint serverless `api/groq.js`) y publica el proyecto (la configuración en `vercel.json` soporta `/admin` sin errores 404).
3. Para migrar de **SQLite** a **Supabase (PostgreSQL)**:
   - Ejecuta [`backend/schema_supabase.sql`](./backend/schema_supabase.sql) en el SQL Editor de Supabase.
   - Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en Vercel (o `DATABASE_URL=postgresql://...` en FastAPI).
