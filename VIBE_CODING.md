# VIBE_CODING.md — Registro de Vibe Coding, Arquitectura e Historial de Prompts

> **Concurso:** Primera Competencia Universitaria de Vibe Coding "LA COPA SISTEMAS 2026"  
> **Institución:** Escuela Profesional de Ingeniería de Sistemas — Universidad Nacional del Altiplano (UNAP)  
> **Proyecto:** PunoRuta Viva (Transporte Urbano y Gestión de Tráfico en Puno)  
> **Fecha y horario oficial de desarrollo:** 27 de noviembre de 2026, 1:30 p. m. – 4:00 p. m. (`-05:00`)

---

## 1. Inteligencia Artificial y Modelos Utilizados

* **Google Gemini (Gemini 3.1 Pro):** Utilizado para el análisis de las bases del concurso, ideación y evaluación de propuestas según la rúbrica oficial, definición del problema, arquitectura funcional de los 5 módulos, redacción de historias de usuario y generación de documentación técnica en Markdown.
* **Google Antigravity (modelo Gemini de razonamiento — IDE):** Utilizado para el Vibe Coding de implementación por fases, diseño del grafo dirigido sobre calles reales de OpenStreetMap, motor de ruteo Dijkstra multimodal, arquitectura portable SQLite $\rightarrow$ PostgreSQL (Supabase), backend FastAPI y frontend React + Vite + Leaflet.
* **Groq API (en producto — `llama-3.3-70b-versatile` / `llama-3.1-8b-instant`):** Integrada dentro de la plataforma web (`/api/groq.js` y `src/services/groqClient.js`) para potenciar el Módulo 4: asistente conversacional en lenguaje natural con inferencia de baja latencia y salida JSON estricta validada sobre la red vial real de Puno.

---

## 2. Skills Aplicados y Decisiones de Arquitectura

### 2.1 Skills utilizados en diseño y documentación
| Skill | Propósito aplicado en el proyecto |
| :--- | :--- |
| **`contest-rules-analysis`** | Revisión de bases oficiales (`Bases_Concurso_Vibe_Coding_LaCopaSistemas.pdf`) y reglas adicionales de GitHub para alinear la solución con los criterios de evaluación y desempate. |
| **`project-ideation-scoring`** | Generación de 4 propuestas enfocadas en el transporte de la región Puno y evaluación ponderada sobre 100 puntos según la rúbrica oficial. |
| **`product-requirements-ux`** | Definición clara del enunciado del problema, ficha técnica del proyecto, diseño de 5 módulos en vista unificada (Ciudadano vs. Autoridad Municipal) e historias de usuario con criterios de aceptación. |
| **`geo-routing-architecture`** | Diseño conceptual del mapa interactivo de Puno (Leaflet/OpenStreetMap), grafo de nodos estratégicos, motor multimodal basado en Dijkstra y recálculo dinámico ante incidentes. |
| **`llm-integration-design`** | Diseño del flujo del buscador conversacional conectado a la API de Groq para traducir consultas cotidianas a parámetros estructurados de ruteo. |
| **`markdown-documentation`** | Estructuración y exportación de la ficha de propuesta (`ficha_de_propuesta_punoruta_viva.md` / `propuesta_detallada_punoruta_viva.md`), plan por fases (`plan_desarrollo_punoruta_viva.md`) y trazabilidad de Vibe Coding (`VIBE_CODING.md`). |

### 2.2 Decisiones de arquitectura guiadas por la realidad vial de Puno
1. **Auditoría previa de inconsistencias:** Se contrastaron los 5 módulos definidos frente a las historias de usuario originales, corrigiendo el cálculo tarifario (de costo por tramo a **tarifa fija por abordaje** de combis en Puno: Adulto `S/ 1.50`, Universitario `S/ 1.00`, Escolar `S/ 0.50`).
2. **Modelado realista "Sin paraderos fijos":** En Puno cualquier esquina de la ruta permite subir, bajar o trasbordar. Cada intersección vial extraída de OpenStreetMap (`480` esquinas únicas) se modeló como nodo de abordaje/trasbordo, con respaldo automático a la esquina más cercana cuando el punto está a más de `350 m`.
3. **Entidad Combi $\rightarrow$ 2 Rutas (Ida y Vuelta):** Cada una de las **20 combis simuladas** (`L01`–`L20`) posee explícitamente 2 rutas dirigidas (`ida` y `vuelta`, `40` rutas en total) entre sus dos puntos extremos (ej. `L01: Barrio San José ↔ Barrio La Rinconada`), alineadas a calles reales OSM y respetando sentidos viales.
4. **Mapa recortado exclusivamente a la ciudad de Puno:** Leaflet aplica `maxBounds` estricto y una máscara poligonal invertida alrededor del área urbana de Puno.
5. **Separación de accesos (`/` vs. `/admin`):** Vista ciudadana pública en `/` sin inicio de sesión (con GPS en Origen y autocompletado normalizado OSM en Destino) y portal exclusivo de Autoridad Municipal en `/admin` con autenticación para validar o descartar reportes y emitir alertas oficiales.
6. **Portabilidad SQLite $\rightarrow$ Supabase (PostgreSQL) + Vercel:** Modelos SQLAlchemy portables en `backend/app/models.py`, esquema PostgreSQL en `backend/schema_supabase.sql` y `src/services/dataAdapter.js` con soporte para despliegue serverless en Vercel (`/api/groq.js` y `vercel.json`).

---

## 3. Historial Cronológico Completo de Prompts

A continuación se consolidan cronológicamente los prompts empleados tanto en la fase inicial de análisis, ideación y especificación como en la fase de ingeniería asistida (implementación de código, pruebas y despliegue).

---

### Parte I — Descubrimiento, Ideación y Ficha de Propuesta

#### Prompt #1 — Análisis de bases, ideación y calificación de propuestas
* **Fase:** Descubrimiento e Ideación
* **Insumo adjunto:** `Bases_Concurso_Vibe_Coding_LaCopaSistemas.pdf`
* **Prompt literal:**
  > *"necesitamos desarrollar una plataforma web que resuelva un poblema relativo a un tema en especifico "problema de transporte en la region de puno: " este son algunos ejemplos " trafico vehicular / mejorar la conectividad de los puntos de una ciudad / plataforma que permita a turistas encontrar un mejor ruta para su recorrido " este proyecto sera para un concurso de vibecoding desplegado, puedes revisar las bases podrias proponer algunos proyectos a desarrollar, y calificalos"*
* **Resultado y validación del equipo:** Se identificaron los puntos críticos de la rúbrica (desempate por Funcionalidad, deploy obligatorio y auditoría de GitHub), se recibieron 4 propuestas evaluadas sobre 100 puntos y el equipo seleccionó la propuesta mejor calificada: **PunoRuta Viva**.

---

#### Prompt #2 — Incorporación de reglas adicionales de GitHub
* **Fase:** Alineamiento a requisitos de entrega
* **Insumo adjunto:** Captura de pantalla con indicaciones adicionales del concurso (`WhatsApp Image 2026-11-27 at 13.53.01.jpg`)
* **Prompt literal:**
  > *"estos son algunas notas mas para el proyecto"*
* **Resultado y validación del equipo:** Se incorporó el requisito obligatorio de incluir un archivo `.md` en el repositorio con la IA utilizada, los Skills aplicados y el Historial de Prompts, respetando la ventana de commits de 1:30 p.m. a 4:00 p.m.

---

#### Prompt #3 — Definición del problema, ficha de propuesta e historias de usuario
* **Fase:** Especificación funcional inicial
* **Prompt literal:**
  > *"1. vamos a desarrollar erste proyecto "PunoRuta Viva — Conectividad de transporte urbano (combis) + desvíos por tráfico en tiempo real. Problema: En Puno las rutas de combis y colectivos no existen en Google Maps, y cualquier congestión en puntos críticos (Av. El Sol, Av. La Torre, Mercado Central, salida a Ciudad Universitaria, pasacalles o lluvias) paraliza los traslados diarios. Qué incluye en 2 horas: Mapa interactivo real de Puno (Leaflet/OpenStreetMap) con líneas de transporte urbano mapeadas conectando nodos clave (UNA Puno, Plaza Mayor, Mercado Central, Terminal Terrestre, Salcedo, Alto Puno, Puerto). Motor de ruteo multimodal (caminata + combi + trasbordo) con algoritmo de camino mínimo (Dijkstra) que muestra tiempo estimado y pasaje. Modo Incidencia / Tráfico: Botones para reportar o simular bloqueos (desfile en Jr. Lima/Av. El Sol, obra, congestión) que recalculan automáticamente las rutas y muestran vías alternas. Buscador conversacional simple ("¿Cómo llego de la UNA al Puerto sin pasar por el tráfico del centro?"). Factor ganador: Ataca un problema que los propios jurados viven todos los días para llegar a la universidad y combina dos ejes del reto (conectividad + tráfico).", puedes definir de forma clara el problema y crear una ficha de propuesta de proyecta que contenga funcionalidades e historias de usuario"*
* **Resultado y validación del equipo:** Se obtuvo la definición formal del problema, los objetivos, los 5 módulos priorizados para MVP y 6 historias de usuario con criterios de aceptación.

---

#### Prompt #4 — Refinamiento de roles de confianza, Groq API y vista unificada
* **Fase:** Iteración de arquitectura y alcance
* **Prompt literal:**
  > *"quiero que modifiques la ficha, incliuiremo el modulo 1 , modulo 2, el modulo 3 para esto pensamos en colocar tipos de usuarios para que un usuario puede ser ciudadano reporte un incidente de trafico, o un directivo de la municipalidad o autoridad del gobierno local (alguien con credibilidad) , el modulo 4 podemos usar la api key de la paltaforma groq y el modulo 5, los usuarios tienen que tener casi la misma vista ya que no hay mucho tiempo, dame la ficha de propuesta funcionalidades e hisotorias de usuario"*
* **Resultado y validación del equipo:** Se redefinió la propuesta adoptando roles diferenciados (**Ciudadano** vs. **Autoridad Municipal / Gobierno Local** para validación oficial de incidencias) e integrando **Groq API** en el buscador conversacional.

---

#### Prompt #5 — Exportación de la ficha de propuesta a Markdown
* **Fase:** Documentación del repositorio
* **Prompt literal:**
  > *"damelo .md"*
* **Resultado y validación del equipo:** Se generó la ficha en Markdown lista para integrarse en GitHub (`ficha_de_propuesta_punoruta_viva.md`).

---

#### Prompt #6 — Consolidación inicial del historial de prompts en Markdown
* **Fase:** Documentación de Vibe Coding (Ideación)
* **Prompt literal:**
  > *"quiero que listes los promts usados y damelo en un documento .md"*
* **Resultado y validación del equipo:** Se generó el documento base consolidando la IA utilizada, los Skills aplicados y el historial de ideación para integrarlo con los prompts de implementación.

---

### Parte II — Implementación Técnica, Código y Despliegue (`14:37` – `15:48`, conversación IDE)

> **Criterio de filtrado de implementación:** Se incluyen los prompts de desarrollo en el IDE con aporte funcional, arquitectónico o de despliegue dentro de la ventana de desarrollo (`14:37` – `15:48`). Se omitieron consultas breves de estado (por ejemplo, solicitudes cortas para mostrar resultados o listar criterios de aceptación) y el borrador inicial duplicado inmediatamente por el Prompt #7.

#### Prompt #7 — Evaluación inicial de la ficha y plan de desarrollo por fases
* **Hora:** `14:37`
* **Aporte:** Define el uso de Leaflet + coordenadas OSM alineadas al mapa, prioriza los módulos sobre historias de usuario incompletas, establece Groq API para IA y solicita evaluar la propuesta y redactar un plan por fases orientando primero a un MVP (sin tocar código aún).

```text
ficha_de_propuesta_punoruta_viva.md estos son la ficha de propuesta para el proyecto, usaremos para el mapa leaflet y para las coordenadas OSM, tratar de alinearlo al mapa de leaflet, lo principal son los modulos definidos, puede que las historias de usuario con concuerden al completo, podrias evaluarla y desarrollar un plan de desarrollo por fases y desarrollo debido a funcionalidades, para la api key usaremo la plataforma de groq, pero construyamos un mvp primero.  no modfiques codigo aun, solo detalla mejor la propuesta y desarrolla un plan de desarrrollo en .md
```

---

#### Prompt #8 — Reglas del concurso, tarifas reales de Puno, red de 20 combis y preguntas técnicas
* **Hora:** `14:51`
* **Aporte:** Integra las bases de *LA COPA SISTEMAS 2026*, fija el stack objetivo de despliegue (Vercel + Supabase, iniciando localmente con SQLite portable a PostgreSQL), define tarifas reales de Puno (`S/ 1.50` adultos, `S/ 1.00` universitario, `S/ 0.50` escolares), búsqueda dual de origen/destino, la regla de que cualquier esquina funciona como paradero y la simulación de 20 combis.

```text
en este caso el proyecto es para un concurso de vibe coding el depliegue sera por vercel y supabase tienes que tener en cuenta eso, por ahora podemos usar sqlite, pero mas adelante cambiaremos a postgre sql,  aqui las
Bases del concurso @[c:\Users\ASUS 40-60\Downloads\bases.txt]   , las tarifas 1.50 adultos, 1.00 universitario, 50 escolares, deber haber dos entradas para la busqueda de origen y destino, luego modificacion para la fase 0 "en este caso no hay paraderos(en la ciudad de puno), asi que cual quier esquina de una ruta se considera un paradero, por ahora las combis y sus rutas seran simuladas seran 20, " aun no modifiques nada y hasme preguntas sobre el proyecto
```

##### Decisiones confirmadas en el cuestionario de aclaración (`14:57`)
* **Alcance horario:** Competencia en curso (cierre `4:00 p. m.`), priorizando MVP desplegable en GitHub + Vercel + Supabase/SQLite.
* **Arquitectura:** Frontend en Vercel y backend en Supabase (PostgreSQL), con pruebas locales en SQLite preparado para migración.
* **Modelo tarifario:** Exclusivamente combis con tarifas fijas por abordaje.
* **Modelo vial:** 20 líneas simuladas (Ida/Vuelta = 40 rutas) alineadas a calles reales OSM de Puno, donde cualquier esquina/vértice permite subir, bajar o trasbordar.
* **Entradas de búsqueda:** Origen mediante geolocalización; destino con autocompletado normalizado en Python desde datos OSM o selección directa sobre el mapa.

---

#### Prompt #9 — Consolidación del plan de desarrollo actualizado
* **Hora:** `15:00`
* **Aporte:** Ratifica el modelo sin paraderos fijos (esquinas como paraderos) con 20 combis simuladas y ordena actualizar el plan de desarrollo con todas las definiciones acordadas.

```text
en este caso no hay paraderos(en la ciudad de puno), asi que cual quier esquina de una ruta se considera un paradero, por ahora las combis y sus rutas seran simuladas seran 20,  si para esa pregunya, por ahora con los datos dados define/actualiza el plan de desarrollo por ahora
```

---

#### Prompt #10 — Separación de accesos (`/admin`), inicio de Fase 0 y recorte geográfico a Puno
* **Hora:** `15:04`
* **Aporte:** Establece acceso público para ciudadanos y login exclusivo de autoridad en `/admin`, inicia la implementación de la Fase 0 y exige correcta superposición Leaflet–OSM con vista estrictamente recortada a la ciudad de Puno.

```text
tienes aue tener  en cuenta que solo habra un login especial para autoridad no para usuarios, podemos usar una url especial para ellos como "/admin", empieza con la fase 0, y tene encuenta el formato del mapa que vas a descargar de osm y trata de solapara los mapas de forma correcta y ademas el mapa en leaflet y osm tiene que estar recortado o visto solo la ciudad de puno
```

---

#### Prompt #11 — Modelado de entidad Combi con doble recorrido (Ida y Vuelta)
* **Hora:** `15:14`
* **Aporte:** Define la relación estructural entre entidad y trayectos: cada combi posee explícitamente dos rutas dirigidas (`ida` y `vuelta`) entre sus dos puntos extremos (por ejemplo, Barrio San José ↔ Barrio La Rinconada).

```text
las rutas estan asociadas a una entidad, es decir, una combi tiene 2 rutas una de ida y otra de vuelta (e. un punto final de ruta esta en san jose, luego el otro punto extremo esta cerca de el barrio rinconada )
```

---

#### Prompt #12 — Conexión GPS con centrado automático, mayor visibilidad de rutas y avance a Fase 2
* **Hora:** `15:33`
* **Aporte:** Mejora la usabilidad antes de completar la Fase 2 añadiendo conexión GPS con centrado automático del mapa en la ubicación actual y refuerzo visual de los trazados de rutas.

```text
antes de seguir con la fase dos, debe haber una opcion para conectar al gps y al presionar la ubicacion actual deberia centrar la vista en el mapa, y debes hacer que las rutas sean mas visibles, modfica eso y luego continua con la fase 2
```

---

#### Prompt #13 — Migración a PostgreSQL (Supabase) y despliegue en producción (Vercel)
* **Hora:** `15:48`
* **Aporte:** Ordena la transición final de SQLite a PostgreSQL en Supabase y el despliegue en Vercel tomando como referencia el repositorio GitHub `https://github.com/dennysanthoni/vaib-coding`.

```text
el proyecto se subio a este git "en este repositorio "https://github.com/dennysanthoni/vaib-coding" " como una rama "" podrias desplegar en vercel y supabase, cambia la base de datos a postgresql, realiza el despliegue
```
