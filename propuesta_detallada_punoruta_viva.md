# PunoRuta Viva — Evaluación Crítica y Propuesta Técnica Detallada (v2)

> **Documentos base:** [`ficha_de_propuesta_punoruta_viva.md`](./ficha_de_propuesta_punoruta_viva.md) y [`bases.txt`](./bases.txt) (*LA COPA SISTEMAS 2026 — UNAP*)  
> **Principio rector:** Los **5 Módulos definidos** mandan sobre las Historias de Usuario. Esta versión incorpora las reglas reales de Puno definidas por el equipo: **sin paraderos fijos (cualquier esquina de la ruta es paradero)**, **20 líneas simuladas de combis (Ida y Vuelta)** alineadas a OSM, **tarifas fijas diferenciadas**, **búsqueda dual (GPS en Origen + Autocompletado normalizado/Mapa en Destino)** y arquitectura **SQLite local lista para migrar a PostgreSQL (Supabase)** con frontend en **Vercel**.

---

## 1. Alineación con las Bases del Concurso ("LA COPA SISTEMAS 2026")

| Criterio oficial (Base XI) | Peso | Cómo lo cubre el diseño de **PunoRuta Viva** |
|----------------------------|------|----------------------------------------------|
| **Repositorio (GitHub)** | 10% | Repositorio nuevo creado durante la jornada oficial con commits progresivos por fase/módulo, sin código previo, incluyendo `.env.example` y `VIBE_CODING.md`. |
| **Funcionalidad** | 15% | Los 5 módulos operativos end-to-end: mapa Leaflet OSM real, 20 rutas Ida/Vuelta con esquinas como paraderos, Dijkstra con tarifas fijas, incidencias Ciudadano/Autoridad, Groq API y KPIs. |
| **Creatividad e innovación** | 15% | Modelado realista de Puno sin paraderos formales ("cualquier esquina es paradero"), doble nivel de confianza en alertas (ciudadano vs. municipalidad) y traductor IA sin alucinaciones. |
| **Calidad técnica** | 15% | Grafo vial real extraído y normalizado con Python (`OSMnx` + `NetworkX`), separación motor/UI, BD portable `SQLite` $\rightarrow$ `PostgreSQL (Supabase)` vía SQLAlchemy + esquema SQL estándar. |
| **Proyecto Publicado (URL)** | 15% | Despliegue en **Vercel** con catálogo OSM empaquetado + `/api/groq` serverless y adaptador de datos resiliente (`FastAPI/SQLite` en local, `Supabase` / estado persistente en nube). |
| **Uso efectivo de IA** | 15% | Groq API (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) dentro del producto + trazabilidad real del desarrollo asistido por IA en `VIBE_CODING.md`. |
| **Sustentación** | 15% | Demo en vivo de flujo completo en 2–3 minutos + botón de reinicio de tráfico para repetir escenarios ante el jurado. |

---

## 2. Evaluación de la Ficha Original y Resoluciones Adoptadas

Al auditar `ficha_de_propuesta_punoruta_viva.md` frente a los **5 Módulos** y la realidad del transporte en Puno, se resuelven **8 puntos críticos**:

| # | Punto evaluado | Problema o brecha en la ficha original | Decisión técnica definitiva |
|---|----------------|----------------------------------------|-----------------------------|
| **1** | **Ausencia de paraderos formales en Puno** | La ficha y HU-01 hablaban de "paraderos principales" fijos (como si fueran estaciones cerradas). | **Regla de esquina-paradero:** En Puno las combis paran en **cualquier esquina** de su ruta. Cada intersección vial OSM (`node_id`) perteneciente al recorrido de una línea actúa como punto válido de subida, bajada y trasbordo. |
| **2** | **Escala de red: 20 líneas simuladas** | La ficha no definía cuántas líneas incluir ni su cobertura. | **20 líneas simuladas** (`L01` a `L20`) con recorridos **Ida y Vuelta** reales trazados sobre la red vial OSM de Puno, cubriendo ejes troncales y barrios (UNA, Alto Puno, Salcedo, Jayllihuaya, Chanu Chanu, Terminal, Puerto, Mercado Central, Plaza Mayor, Hospital, Bellavista, Laykakota, Huajsapata, Chejoña, Miraflores, Vallecito). |
| **3** | **Tarifas fijas oficiales de Puno (solo combis)** | Obj. 2 y HU-02 hablaban de "comparar tarifa" y costo por tramo, contradiciendo al Módulo 2. | Solo se operan **combis** con **pasaje fijo por abordaje** (sin costo por tramo): **Adulto `S/ 1.50`**, **Universitario `S/ 1.00`**, **Escolar `S/ 0.50`**. Cambiar de combi (trasbordo) cobra otro pasaje fijo de la categoría activa. *"Más económica"* prioriza rutas directas (1 pasaje). |
| **4** | **Rutas dirigidas Ida y Vuelta** | Un grafo simple no dirigido permitiría rutas en sentido contrario por calles `oneway` del centro de Puno. | **Grafo dirigido (`DiGraph`)** por estado `(esquina_osm, linea_id, sentido)` con sentidos `IDA` y `VUELTA` separados sobre vías reales de OSM. |
| **5** | **Dos entradas diferenciadas (Origen / Destino)** | La ficha solo mencionaba "selectores o clic". | **Origen:** botón de **Geolocalización GPS** (`Mi ubicación actual`) + selección manual en mapa como respaldo. **Destino:** **autocompletado normalizado de calles/esquinas/zonas de Puno** (limpiado con Python + OSM) + **clic directo en el mapa Leaflet**. |
| **6** | **Fallback si no hay combi cercana** | HU-01 asumía selección exacta sobre la red. | Si el punto de origen o destino no tiene esquina de ruta a $\le 350\text{ m}$, Dijkstra enlaza automáticamente la **esquina de ruta más cercana** con caminata punteada inicial/final y aviso claro al usuario. |
| **7** | **Persistencia SQLite $\rightarrow$ Supabase + Vercel** | La ficha no contemplaba BD relacional ni compatibilidad serverless en Vercel. | Backend local **FastAPI + SQLAlchemy 2.0 + SQLite** con esquema SQL portable 100% a **PostgreSQL (Supabase)**. El frontend en Vercel usa `DataRepository` dual (API/Supabase cuando está configurado + catálogo OSM estático y `localStorage` como respaldo inmediato para que la URL publicada nunca falle). |
| **8** | **Groq API segura y KPIs calculados** | `VITE_GROQ_API_KEY` quedaría expuesta en producción y los KPIs no tenían fórmula. | `.env.local` en pruebas locales + función `/api/groq` en Vercel + parser local de respaldo. Semáforo de fluidez y *minutos ahorrados* calculados matemáticamente sobre las aristas del grafo. |

---

## 3. Especificación Geográfica: OSM + Python + Leaflet

### 3.1 Pipeline de limpieza y normalización OSM con Python (Fase 0)
Aprovechando las librerías instaladas en el entorno (`Python 3.13`, `OSMnx 2.0.6`, `NetworkX 3.5`, `GeoPandas 1.1.1`, `Shapely 2.1.2`):
1. **Descarga del grafo vial de Puno (`drive`):** Acotado al área urbana de Puno (`[-15.888, -70.068]` a `[-15.792, -69.982]`).
2. **Extracción y limpieza de esquinas (intersecciones):**
   - Cada nodo de intersección relevante obtiene `corner_id` (ID OSM), `lat`, `lng` y etiqueta normalizada de cruce (ej. `"Av. El Sol con Jr. Tacna"`, `"Av. La Torre con Av. Costanera"`).
   - **Normalización textual para autocompletado:** Unificación de minúsculas/tildes, expansión y alias de vías (`"Jr."` $\leftrightarrow$ `"Jiron"`, `"Av."` $\leftrightarrow$ `"Avenida"`, `"UNA Puno"` / `"UNAP"` / `"Ciudad Universitaria"`), eliminando duplicados de segmentos consecutivos de la misma calle.
3. **Generación de 20 rutas simuladas alineadas a OSM (Ida y Vuelta):**
   - Para cada una de las 20 líneas, se definen anclas reales origen–intermedios–destino y **NetworkX (`shortest_path` sobre el grafo dirigido OSM)** calcula la trayectoria exacta por calles respetando `oneway=yes` tanto para **Ida** como para **Vuelta**, guardando:
     - La secuencia de `esquinas` (`corner_ids`) donde se puede subir/bajar/trasbordar.
     - La geometría exacta `[lat, lng][]` de cada tramo entre esquinas para dibujarla fielmente sobre **Leaflet + OpenStreetMap** sin atravesar manzanas ni el Lago Titicaca.

### 3.2 Nodos de referencia OSM ya verificados en Puno
- **UNA Puno (Av. Sesquicentenario):** `-15.8242768, -70.0161264`
- **Alto Puno:** `-15.8115351, -70.0322977`
- **Bellavista:** `-15.8316452, -70.0244747`
- **Muelle / Puerto de Puno:** `-15.8352276, -70.0146787`
- **Eje Av. La Torre / Estación:** `-15.8357195, -70.0263794`
- **Mercado Central (Jr. Tacna):** `-15.8374864, -70.0265406`
- **Parque Pino:** `-15.8377634, -70.0280229`
- **Plaza de Armas (Jr. Puno):** `-15.8408816, -70.0276772`
- **Cerrito de Huajsapata:** `-15.8409551, -70.0313946`
- **Hospital Regional Manuel Núñez Butrón (Av. El Sol):** `-15.8431526, -70.0220051`
- **Terminal Terrestre (Jr. 1ro de Mayo):** `-15.8436117, -70.0170575`
- **Laykakota:** `-15.8504210, -70.0188779`
- **Salcedo:** `-15.8687992, -69.9986595`

---

## 4. Especificación Detallada de los 5 Módulos (Vista Unificada)

### Módulo 1: Mapa Interactivo y Red de 20 Líneas de Puno
- Mapa **Leaflet + teselas OpenStreetMap** centrado en Puno (`[-15.8402, -70.0219]`, zoom `14`).
- Visualización selectiva de las **20 líneas simuladas de combis** con colores diferenciados, filtro por línea y conmutador **`Ida` / `Vuelta` / `Ambos`**.
- Indicador claro en popup/tooltip: *"En Puno cualquier esquina de esta ruta funciona como punto de subida o bajada"*, mostrando qué líneas cruzan cada esquina al inspeccionar el mapa.

### Módulo 2: Motor de Ruteo Multimodal (Dijkstra en Esquinas) y Tarifas Fijas
- **Dos entradas claras de búsqueda:**
  1. **Origen:** Botón **Geolocalización GPS (`Mi ubicación`)** como acción principal + opción de clic en mapa o búsqueda rápida si el navegador no tiene permiso o se prueba desde fuera de Puno.
  2. **Destino:** **Buscador con autocompletado normalizado** (calles, cruces/esquinas, barrios y puntos clave de Puno generados con Python+OSM) + **clic directo en el mapa Leaflet**.
- **Reglas de cálculo:**
  - **Cualquier esquina de ruta = paradero:** El motor conecta el punto de Origen con todas las esquinas de las 20 líneas dentro de `350 m`; si no hay ninguna combi cerca, conecta con las `K=3` **esquinas de ruta más cercanas** (caminata punteada + aviso). Igual en Destino.
  - **Trasbordo natural en esquinas compartidas:** Si la Línea A y la Línea B pasan por la misma esquina (o esquinas a $\le 120\text{ m}$ a pie), Dijkstra permite trasbordo.
  - **Tarifas fijas por categoría (solo combis, sin costo por tramo):**
    - **Adulto:** `S/ 1.50` por combi abordada
    - **Universitario:** `S/ 1.00` por combi abordada
    - **Escolar:** `S/ 0.50` por combi abordada
  - **Modos de optimización:** `Más rápida` (menor tiempo total) vs. `Más económica / Menos trasbordos` (prioriza 1 solo pasaje evitando trasbordos).

### Módulo 3: Gestión de Incidencias con Roles de Confianza
- **Vista unificada** con selector en barra superior: `Modo Ciudadano` / `Modo Autoridad Municipal`.
- **Ciudadano:** reporta incidente sobre una esquina o tramo de calle (congestión, obra, lluvia, pasacalle, accidente). Insignia **ámbar (`Reporte Ciudadano · En revisión`)**; penalización moderada (`×1.65`) en Dijkstra.
- **Autoridad Municipal:** emite **Alertas Oficiales** (cierre total o desvío severo `×3.5`, insignia **azul/roja `Oficial · Municipalidad`**), y **Valida** (eleva a oficial) o **Descarta** reportes ciudadanos, forzando el recálculo inmediato de la ruta activa.

### Módulo 4: Asistente Conversacional con Groq API
- Barra de consulta natural + **chips de ejemplo en un clic** conectados a **Groq API** (`llama-3.3-70b-versatile` o `llama-3.1-8b-instant`).
- El prompt entrega el **catálogo normalizado de zonas/calles principales** y las **incidencias activas**; Groq responde JSON estricto (`originQuery`, `destinationQuery`, `fareType`, `preference`, `avoidIncidents`, `reply`).
- El cliente resuelve las coordenadas reales sobre el catálogo OSM, ejecuta **Dijkstra** de forma determinística, rellena ambas entradas (Origen y Destino), dibuja la ruta en Leaflet y muestra la explicación coherente. Incluye fallback local si no hay API key o falla la red.

### Módulo 5: Panel de Estado Urbano y KPIs
- **Semáforo de fluidez vial:** `Fluido` ($\ge 80\%$), `Moderado` ($50\text{–}79\%$), `Crítico` ($< 50\%$) ponderando alertas oficiales (`×3`) y reportes ciudadanos (`×1`).
- **Contadores en tiempo real:** Alertas Oficiales vs. Reportes Ciudadanos.
- **Minutos ahorrados con desvío:** Diferencia real entre seguir la ruta habitual afectada por incidencias vs. tomar la ruta alterna recalculada.
- **Botón `Restablecer tráfico normal`** para limpiar incidentes durante pruebas y sustentación.

---

## 5. Historias de Usuario Realignadas (v2)

| ID | Rol | Historia de Usuario Actualizada | Criterios de Aceptación | Módulos |
|----|-----|---------------------------------|-------------------------|---------|
| **HU-01** | Ciudadano / Estudiante | **Como** pasajero en Puno, **quiero** visualizar las 20 líneas simuladas de combis (Ida y Vuelta) alineadas al mapa OSM y saber en qué esquina subir o bajar desde mi ubicación GPS hacia cualquier destino buscado o clicado, **para** orientarme sin depender de paraderos fijos. | - Mapa Leaflet OSM muestra 20 rutas diferenciadas con sentidos `Ida` y `Vuelta`.<br>- Origen soporta botón GPS (y clic en mapa como respaldo).<br>- Destino soporta autocompletado normalizado OSM y clic en mapa.<br>- Si no pasa ninguna combi cerca, traza caminata hacia la esquina de ruta más cercana. | M1, M2 |
| **HU-02** | Ciudadano / Estudiante / Escolar | **Como** usuario de combi en Puno, **quiero** seleccionar mi tarifa fija (**Adulto S/ 1.50**, **Universitario S/ 1.00**, **Escolar S/ 0.50**) y elegir entre ruta más rápida o con menos trasbordos, **para** conocer exactamente cuántos pasajes pagaré sin cobros por tramo. | - Un tramo largo en la misma combi cuesta exactamente 1 pasaje fijo según perfil.<br>- Un trasbordo a otra combi suma +1 pasaje fijo.<br>- El modo *Más económica* prioriza rutas directas (1 pasaje). | M2 |
| **HU-03** | Ciudadano | **Como** ciudadano en ruta, **quiero** reportar congestión, lluvia o bloqueos en una esquina o calle, **para** alertar a otros pasajeros y recalcular demoras. | - Registra incidente con etiqueta ámbar `Reporte Ciudadano · En revisión`.<br>- Penaliza los segmentos afectados y actualiza el tiempo estimado. | M3 |
| **HU-04** | Autoridad Municipal | **Como** autoridad local de tránsito, **quiero** emitir cierres viales oficiales y validar o descartar reportes ciudadanos en la misma interfaz, **para** forzar desvíos seguros. | - El selector superior desbloquea **Alerta Oficial**, **Validar** y **Descartar**.<br>- Bloqueos oficiales redirigen la ruta activa por vías alternas al instante. | M3 |
| **HU-05** | Ciudadano / Turista | **Como** usuario que no conoce Puno, **quiero** pedir una ruta en lenguaje natural mediante Groq IA, **para** obtener el origen/destino aplicados automáticamente en el mapa y una explicación clara. | - Envía consulta + zonas + incidencias a Groq y recibe JSON validado.<br>- Ejecuta Dijkstra real, dibuja la ruta y explica qué combi y esquina tomar. | M4 |
| **HU-06** | Ciudadano / Autoridad | **Como** usuario o gestor, **quiero** ver un tablero compacto de fluidez vial, alertas por confianza y minutos ahorrados por desvío, **para** evaluar el impacto del tráfico al instante. | - Semáforo dinámico (`Fluido`/`Moderado`/`Crítico`), conteo separado y botón `Restablecer tráfico normal`. | M5 |
