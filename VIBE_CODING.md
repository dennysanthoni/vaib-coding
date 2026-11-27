# VIBE_CODING.md — Registro de Desarrollo Asistido por IA

> **Proyecto:** PunoRuta Viva  
> **Concurso:** LA COPA SISTEMAS 2026 — Escuela Profesional de Ingeniería de Sistemas (UNAP)  
> **Fecha de desarrollo:** 27 de noviembre de 2026 (horario oficial de competencia)

---

## 1. Herramientas de IA y Modelos Utilizados
- **Asistente de ingeniería y Vibe Coding:** Google Antigravity (modelo Gemini de razonamiento) para evaluación de propuesta, diseño del grafo dirigido, pipeline geográfico OSM, arquitectura portable SQLite $\rightarrow$ PostgreSQL y componentes React/Leaflet.
- **Motor de IA integrado en el producto:** **Groq API** (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) con salida JSON estricta para traducir consultas en lenguaje natural a parámetros validados sobre la red vial real de Puno.

---

## 2. Arquitectura Guiada por Decisiones Reales de Puno
1. **Auditoría previa de inconsistencias:** Se contrastaron los 5 módulos definidos frente a las historias de usuario originales, corrigiendo el cálculo tarifario (de costo por tramo a **tarifa fija por abordaje** de combis en Puno: Adulto `S/ 1.50`, Universitario `S/ 1.00`, Escolar `S/ 0.50`).
2. **Modelado realista "Sin paraderos fijos":** En Puno cualquier esquina de la ruta permite subir, bajar o trasbordar. Cada intersección vial extraída de OpenStreetMap (`480` esquinas únicas) se modeló como nodo de abordaje/trasbordo.
3. **Entidad Combi $\rightarrow$ 2 Rutas (Ida y Vuelta):** Cada una de las **20 combis simuladas** posee explícitamente 2 rutas dirigidas (`ida` y `vuelta`) entre sus dos puntos extremos (ej. `L01: Barrio San José ↔ Barrio La Rinconada`), alineadas a calles reales OSM y respetando sentidos viales.
4. **Mapa recortado exclusivamente a la ciudad de Puno:** Leaflet aplica `maxBounds` estricto y una máscara poligonal invertida alrededor del área urbana de Puno.
5. **Separación de accesos:** Vista ciudadana pública en `/` sin inicio de sesión y portal exclusivo de Autoridad Municipal en `/admin` con autenticación.
6. **Portabilidad SQLite $\rightarrow$ Supabase (PostgreSQL) + Vercel:** Modelos SQLAlchemy portables en `backend/app/models.py`, DDL equivalente en `backend/schema_supabase.sql` y `dataAdapter.js` con respaldo para despliegue serverless en Vercel.

---

## 3. Historial Resumido de Prompts Clave
1. **Evaluación y planificación por fases:** Análisis de la ficha inicial, identificación de brechas entre módulos e historias de usuario y estructuración del plan por fases priorizando un MVP funcional.
2. **Alineación Leaflet + OSM y modelo de esquinas:** Extracción de coordenadas verificadas de Puno en OpenStreetMap, generación de 20 líneas simuladas (`40` rutas Ida/Vuelta) con geometrías reales de calles y limpieza/normalización de nombres para autocompletado.
3. **Motor Dijkstra multimodal y tarifas fijas:** Implementación del algoritmo sobre estados `(esquina, combi, sentido)` con nodos concentradores (`hub`), cálculo por abordaje (`S/ 1.50 / 1.00 / 0.50`), fallback automático a la esquina más cercana (`> 350 m`) y desvíos ante alertas ciudadanas vs. oficiales.
4. **Acceso `/admin`, GPS y asistencia con Groq:** Separación de flujo ciudadano `/` y portal `/admin` con validación/descarte de reportes, conexión GPS con centrado automático del mapa y capa de rutas de alta visibilidad, proxy `/api/groq.js` para Vercel y pruebas automatizadas del motor (`tests/engine.test.mjs`).
