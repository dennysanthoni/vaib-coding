# PunoRuta Viva — Ficha de Propuesta de Proyecto

> **Concurso Universitario de Vibe Coding "LA COPA SISTEMAS 2026"**
>
> Escuela Profesional de Ingeniería de Sistemas — Universidad Nacional del Altiplano (UNAP)
>
> **Temática:** Transporte en la Región Puno (Conectividad Urbana + Tráfico Vehicular)

## 1. Definición del Problema

En la ciudad de Puno, el transporte público urbano (combis y colectivos) no se encuentra digitalizado en plataformas convencionales como Google Maps. Como resultado, estudiantes universitarios, ciudadanos y turistas dependen del conocimiento empírico para identificar qué línea tomar, dónde realizar trasbordos y cuánto cuesta cada trayecto.

Adicionalmente, debido a la topografía de la ciudad y a las vías estrechas del centro histórico, incidentes cotidianos —como obras viales, congestión en horas punta, lluvias intensas o pasacalles en ejes críticos (**Av. El Sol, Av. La Torre, Jr. Lima, Mercado Central y accesos a Ciudad Universitaria UNA Puno**)— colapsan rápidamente la circulación sin un mecanismo ágil que combine reportes ciudadanos con validación de autoridades locales para recalcular rutas alternas en tiempo real.

**Enunciado del problema:**

*Los usuarios del transporte urbano en Puno carecen de una plataforma accesible y confiable que integre las rutas reales de combis con alertas dinámicas de tráfico verificadas, ocasionando pérdidas de tiempo, sobrecostos por trasbordos innecesarios y desorientación ante bloqueos imprevistos.*

## 2. Ficha Técnica del Proyecto

| Campo | Detalle | 
| ----- | ----- | 
| **Nombre del proyecto** | **PunoRuta Viva** | 
| **Subtítulo** | Plataforma web inteligente de transporte urbano, alertas viales verificadas y asistencia conversacional para Puno | 
| **Público objetivo** | Estudiantes de la UNA Puno, ciudadanos en general, turistas y autoridades locales de tránsito | 
| **Roles de usuario (Vista Unificada)** | **1. Ciudadano / Estudiante:** consulta rutas, explora líneas y envía reportes comunitarios de tráfico.  **2. Autoridad Municipal / Gobierno Local:** opera sobre la misma interfaz con privilegios para emitir bloqueos oficiales verificados y validar o descartar reportes ciudadanos. | 
| **Motor de IA en la app** | **Groq API** (modelos Llama de baja latencia) para el asistente conversacional de ruteo en lenguaje natural | 
| **Stack tecnológico (MVP)** | React + Vite + Tailwind CSS, **Leaflet + OpenStreetMap**, motor de grafos **Dijkstra** en cliente, Groq API y despliegue en **Vercel** | 
| **Repositorio y trazabilidad** | GitHub con registro de Vibe Coding (`VIBE_CODING.md`: IA utilizada, Skills e Historial de Prompts) | 

## 3. Objetivos

### Objetivo General

Desarrollar y desplegar una plataforma web de vista unificada que optimice la movilidad urbana en la ciudad de Puno mediante el mapeo de rutas de combis, el recálculo inteligente de recorridos ante alertas viales con niveles de credibilidad (ciudadano vs. autoridad municipal) y asistencia conversacional impulsada por Groq API.

### Objetivos Específicos

1. Georreferenciar los nodos estratégicos y corredores principales de transporte urbano de Puno en un mapa interactivo abierto.

2. Implementar un motor de ruteo multimodal (caminata + combi + trasbordo) basado en el algoritmo de Dijkstra que compare tiempo estimado y tarifa.

3. Incorporar un sistema de incidencias de tráfico con doble nivel de confianza (reporte comunitario vs. alerta oficial municipal) que recalcule vías alternas automáticamente.

4. Integrar la API de **Groq** para interpretar consultas de movilidad en lenguaje natural y devolver rutas ejecutables en el mapa junto con explicaciones claras.

5. Presentar un tablero compacto de métricas urbanas que refleje en tiempo real la fluidez vial y el impacto de los bloqueos activos.

## 4. Funcionalidades del Sistema (5 Módulos en Vista Unificada)

Para maximizar la velocidad de desarrollo y la claridad en la experiencia de usuario, ambos perfiles utilizan **una única interfaz principal** (mapa interactivo + panel lateral), cambiando permisos y controles visibles mediante un **selector rápido de perfil en la barra superior** (`Modo Ciudadano` / `Modo Autoridad Municipal`).

### Módulo 1: Mapa Interactivo y Red de Transporte de Puno

* Mapa real de Puno renderizado con **Leaflet + OpenStreetMap** (sin costos ni bloqueos de API keys).

* Nodos clave georreferenciados: **UNA Puno (Ciudad Universitaria), Plaza Mayor, Mercado Central, Terminal Terrestre, Puerto / Muelle, Salcedo y Alto Puno**, articulados por ejes críticos (Av. El Sol, Av. La Torre, Av. Simón Bolívar, Av. Floral y Costanera).

* Capas activables para explorar las líneas de combis con colores diferenciados y sus paraderos principales.

* incluye rutas de ida y vuelta de las combis

### Módulo 2: Motor de Ruteo Multimodal (Dijkstra)

* Selección de origen y destino desde selectores, clic directo en el mapa.

* el calculo de las rutas debe ser por mi ubicacion la ubicacion destino y las rutas que pasan por ahi (los pasajes son los mismo en puno, no hay costo por tramo)

* si no hay combi cercana entonces la ruta mas cercana al punto destino 

### Módulo 3: Gestión de Incidencias y Tráfico con Roles de Confianza

* **Perfil Ciudadano (vista base):**

  * Permite reportar incidentes en nodos o tramos (congestión, accidente, lluvia intensa, bloqueo).

  * El incidente aparece en el mapa con insignia **ámbar (`Reporte Ciudadano · En revisión`)**, aplicando una penalización moderada al cálculo de rutas y alertando a otros usuarios.

* **Perfil Autoridad Municipal / Gobierno Local (misma vista + controles de credibilidad):**

  * Habilita la emisión directa de **Alertas Oficiales** (obras, desfiles, cierres programados) con insignia **azul/roja (`Oficial · Municipalidad de Puno`)**, bloqueando o penalizando fuertemente el tramo y forzando el recálculo inmediato de desvíos.

  * Permite **Validar** un reporte ciudadano (elevándolo a estado *Oficial Verificado*) o **Descartarlo** si no corresponde, directamente desde la lista lateral de incidencias.

### Módulo 4: Asistente Conversacional con Groq API

* Barra de consulta inteligente conectada a **Groq API** (ej. `llama-3.1-8b-instant` o `llama-3.3-70b-versatile`).

* Recibe la pregunta del usuario en lenguaje natural (ej.: *"¿Cómo llego de la UNA al Puerto evitando el tráfico del centro y gastando poco?"*) junto con el catálogo de nodos y las incidencias activas.

* Devuelve una estructura JSON (`origen`, `destino`, `modo`, `evitar_incidencias`) que ejecuta automáticamente Dijkstra en el mapa, acompañada de una explicación breve y contextualizada.

* Incluye chips de consultas rápidas de ejemplo y manejo seguro de la credencial mediante variable de entorno (`VITE_GROQ_API_KEY`).

### Módulo 5: Panel de Estado Urbano y KPIs

* Resumen compacto integrado en la vista principal con:

  * **Semáforo de fluidez vial** de Puno (`Fluido` / `Moderado` / `Crítico`) calculado dinámicamente.

  * Contadores diferenciados de **Alertas Oficiales Verificadas** y **Reportes Ciudadanos**.

  * Indicador de minutos ahorrados con la ruta alterna y botón rápido de **Restablecer tráfico normal** para facilitar pruebas y demostraciones.

## 5. Historias de Usuario y Criterios de Aceptación

| ID | Rol | Historia de Usuario | Criterios de Aceptación | Módulo | 
| ----- | ----- | ----- | ----- | ----- | 
| **HU-01** | Ciudadano / Estudiante | **Como** estudiante de la UNA Puno, **quiero** visualizar las líneas de combis y calcular mi ruta de origen a destino en el mapa, **para** saber qué línea tomar, dónde hacer trasbordo y cuánto tiempo demoraré. | \- El mapa muestra nodos reales y líneas diferenciadas por color.  \- Al elegir origen y destino, Dijkstra dibuja la ruta (caminata punteada + combi continua) y detalla pasos y duración estimada. | M1, M2 | 
| **HU-02** | Ciudadano / Estudiante | **Como** pasajero frecuente, **quiero** seleccionar tarifa universitaria o general y priorizar rapidez o economía, **para** controlar mi presupuesto diario de transporte. | \- Permite alternar entre tarifa *Universitaria* y *General*.  \- Permite elegir entre *Más rápida* y *Más económica*, recalculando costo total y trasbordos al instante. | M2 | 
| **HU-03** | Ciudadano | **Como** ciudadano en trayecto, **quiero** reportar congestión o bloqueos que presencie en la calle, **para** advertir a otros usuarios en tiempo real. | \- Permite registrar un incidente indicando tramo/nodo y motivo desde el panel lateral.  \- El reporte se muestra en el mapa con la etiqueta **Reporte Ciudadano** y actualiza el estado del trayecto. | M3 | 
| **HU-04** | Autoridad Municipal | **Como** directivo de la Municipalidad o autoridad local, **quiero** emitir cierres viales oficiales y validar o descartar reportes ciudadanos desde la misma interfaz, **para** brindar información confiable y desvíos seguros. | \- El selector de perfil en la barra superior desbloquea controles de **Validar / Descartar** sobre reportes ciudadanos y el botón de **Alerta Oficial**.  \- Las incidencias oficiales o validadas muestran sello **Oficial Verificado** y fuerzan el recálculo automático de ruta alterna. | M3 | 
| **HU-05** | Ciudadano / Turista | **Como** usuario que no conoce las rutas locales, **quiero** consultar mi viaje en lenguaje natural mediante IA (Groq), **para** obtener automáticamente la mejor ruta dibujada en el mapa y una recomendación clara. | \- Envía la consulta junto al contexto vial actual a la API de Groq.  \- Aplica automáticamente origen, destino y preferencias en el mapa y muestra una explicación textual coherente.  \- Incluye ejemplos de consulta en un clic. | M4 | 
| **HU-06** | Ciudadano / Autoridad | **Como** usuario o gestor de movilidad, **quiero** visualizar un resumen en tiempo real del estado vial de Puno, **para** conocer el nivel de congestión y la cantidad de incidentes oficiales y comunitarios activos. | \- Muestra el índice de fluidez global, conteo separado de alertas oficiales vs. ciudadanas y tiempo estimado ahorrado.  \- Se actualiza reactivamente ante cada alta, validación o eliminación de incidencias. | M5 | 
