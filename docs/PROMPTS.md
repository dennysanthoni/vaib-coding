# Registro de prompts

## Infraestructura base

```text
Actúa como un ingeniero de software senior especializado en React y arquitectura frontend.

Estamos construyendo PunoRuta Viva, una aplicación web de transporte público urbano para la ciudad de Puno.

El proyecto tendrá tres funcionalidades principales:

1. Visualización de recorridos de combis y micros mediante líneas identificadas por número y color.
2. Consulta de rutas mediante origen y destino, identificando las líneas más cercanas.
3. Gestión de bloqueos de vías por personal autorizado, con vencimiento automático y liberación manual.

En esta primera etapa, construye únicamente la infraestructura base del proyecto.

Tareas:

- Inspecciona el proyecto React + Vite existente.
- Verifica las dependencias instaladas e instala las faltantes.
- Configura Tailwind CSS, Leaflet, React Leaflet y Supabase.
- Organiza una arquitectura modular que permita trabajar a tres desarrolladores independientemente.
- Crea carpetas independientes para mapa, rutas y bloqueos.
- Crea una interfaz provisional con un mapa interactivo centrado en Puno.
- Prepara las variables de entorno mediante `.env.example`, sin inventar credenciales.
- Configura `.gitignore` para proteger información sensible.
- Crea un README.md con instrucciones de instalación y ejecución.
- Registra este prompt en `docs/PROMPTS.md`.
- Ejecuta las comprobaciones de compilación y ESLint, y corrige los errores encontrados.

Restricciones:

- No implementes todavía las tres funcionalidades completas.
- No inventes recorridos reales de transporte público.
- No utilices credenciales ficticias como si fueran reales.
- Evita dependencias y componentes innecesarios.
- No realices commits ni despliegues sin autorización.

Al finalizar, informa qué archivos creaste, qué modificaste, qué comprobaciones realizaste y qué configuraciones quedan pendientes.

Ejecuta directamente las modificaciones sobre el proyecto.
```

## Conexión a Supabase

```text
Continúa con la segunda etapa del proyecto PunoRuta Viva.

Ya he creado el proyecto en Supabase. Configura la conexión utilizando las siguientes credenciales públicas:

VITE_SUPABASE_URL=[valor omitido]
VITE_SUPABASE_PUBLISHABLE_KEY=[valor omitido]

Realiza las siguientes tareas:

1. Crea el archivo .env.local con las variables proporcionadas.
2. Adapta src/lib/supabase.js para utilizar estas variables mediante import.meta.env.
3. Actualiza .env.example dejando los valores vacíos.
4. Verifica que .env.local esté excluido de Git.
5. Comprueba la conectividad real con Supabase, diferenciando los errores de conexión de los errores por tablas inexistentes o permisos.
6. Ejecuta las pruebas de compilación y ESLint.
7. Actualiza README.md y registra el prompt en docs/PROMPTS.md sin incluir los valores de las credenciales.

No implementes todavía las funcionalidades finales. No realices commits ni despliegues.

Ejecuta directamente los cambios e informa los resultados.
```

## Esquema de base de datos y contratos

```text
Continúa con la tercera etapa del proyecto PunoRuta Viva.

Actúa como arquitecto de software y especialista en PostgreSQL y Supabase.

Inspecciona el repositorio actual y construye el esquema de base de datos compartido para las tres funcionalidades acordadas:

- F01: Visualización de recorridos de combis y micros por número y color.
- F02: Consulta de origen y destino, identificando líneas cercanas y puntos de abordaje y descenso.
- F03: Gestión de bloqueos temporales de vías por personal autorizado.

Crea las siguientes tablas:

- lineas
- paraderos
- linea_paraderos
- tramos
- bloqueos
- perfiles

Requisitos:

1. Define claves primarias, foráneas, restricciones e índices.
2. Utiliza estructuras geográficas compatibles con Leaflet.
3. Permite que una vía bloqueada afecte a todas las líneas que utilizan esa vía.
4. Permite consultas públicas sin autenticación.
5. Restringe la gestión de bloqueos a operadores autorizados mediante Supabase Auth y RLS.
6. Impide la autoasignación de permisos de operador.
7. Configura explícitamente los permisos GRANT.
8. Implementa el vencimiento de bloqueos mediante timestamps de PostgreSQL.
9. Prepara Supabase Realtime para notificar cambios de bloqueos.
10. Genera datos ficticios de demostración, claramente identificados.
11. Define contratos de datos compartidos para los tres módulos.

Genera los siguientes archivos:

- supabase/migrations/001_initial_schema.sql
- supabase/seed.sql
- docs/DATABASE.md
- docs/DATA_CONTRACTS.md

Actualiza README.md y registra este prompt en docs/PROMPTS.md.

No implementes todavía las interfaces finales.

No ejecutes el SQL en Supabase remoto hasta que sea revisado.

Ejecuta las comprobaciones disponibles y realiza un commit con el mensaje:

feat: definir esquema de base de datos y contratos compartidos

No realices push todavía.

Al finalizar, explica las decisiones técnicas, relaciones entre tablas, resultados de las comprobaciones y pasos pendientes para ejecutar el SQL en Supabase.
```

## Servicios compartidos e integración

```text
Actúa como ingeniero de software senior y continúa con la cuarta etapa de PunoRuta Viva.

El proyecto ya cuenta con infraestructura React + Vite, Tailwind CSS, Leaflet, conexión con Supabase, esquema PostgreSQL y contratos de datos compartidos.

**Objetivo**

Finalizar la integración del backend con el frontend y preparar una base funcional que permita a los tres integrantes desarrollar sus funcionalidades independientemente.

**Tareas**

1. Inspecciona el código existente y los archivos DATABASE.md y DATA_CONTRACTS.md.
2. Verifica que las tablas, vistas y funciones requeridas existan en Supabase remoto.
3. Comprueba que los datos de demostración puedan recuperarse correctamente.
4. Implementa servicios compartidos y reutilizables para:
   - Consultar líneas de transporte.
   - Obtener recorridos y geometrías.
   - Consultar paraderos cercanos.
   - Consultar bloqueos activos.
   - Gestionar autenticación y verificar permisos de operadores.
   - Suscribirse a cambios de bloqueos mediante Realtime.
5. Implementa manejo de errores, estados de carga y respuestas vacías.
6. Comprueba que las estructuras de datos respeten los contratos establecidos.
7. Verifica que los usuarios anónimos no puedan modificar bloqueos.
8. Realiza una prueba mínima de integración mostrando los recorridos ficticios en el mapa provisional.
9. Documenta cómo utilizar cada servicio mediante ejemplos de código.
10. Actualiza README.md y registra este prompt en docs/PROMPTS.md.

**Restricciones**

- No desarrolles todavía las interfaces definitivas.
- No implementes completamente F01, F02 ni F03.
- No modifiques el esquema remoto sin autorización.
- No inventes recorridos reales de Puno.
- No expongas credenciales sensibles.
- Si falta alguna configuración en Supabase, informa exactamente cómo resolverla.

**Validación y control de versiones**

- Ejecuta npm run build.
- Ejecuta npm run lint.
- Realiza las pruebas de integración disponibles.
- Verifica los archivos incluidos en Git.
- Realiza un commit con el mensaje:

feat: integrar servicios compartidos y validar conexión con Supabase

- Ejecuta git push origin main si las comprobaciones son satisfactorias.

Al finalizar, informa los archivos creados, las pruebas realizadas, el hash del commit, el estado de GitHub y las configuraciones pendientes.
```

## Preparación para Vercel y entrega al equipo

```text
Finaliza el proyecto base PunoRuta Viva y prepáralo para su despliegue en Vercel y distribución al equipo.

Realiza directamente las siguientes tareas:

1. Verifica la conexión remota con Supabase y la disponibilidad de las tablas, vistas y funciones.
2. Comprueba que el mapa cargue los recorridos de demostración desde Supabase.
3. Configura el proyecto para su despliegue en Vercel.
4. Documenta las variables de entorno necesarias.
5. Prepara las instrucciones para que cada integrante pueda clonar, configurar y ejecutar el proyecto.
6. Documenta los servicios compartidos y los requisitos de las tres funcionalidades acordadas.
7. Ejecuta npm run build y npm run lint.
8. Registra este prompt en docs/PROMPTS.md.
9. Verifica que no existan credenciales sensibles en Git.
10. Realiza un commit con el mensaje:

chore: finalizar infraestructura base y preparar despliegue

11. Ejecuta git push origin main.

No desarrolles las funcionalidades finales ni modifiques el diseño provisional. No simules resultados exitosos si Supabase remoto todavía presenta errores.

Al finalizar, proporciona el hash del commit, confirma el estado de GitHub e indica los pasos manuales pendientes para completar el despliegue en Vercel.
```

## Implementación de las tres funcionalidades

```text
Actúa como desarrollador full-stack senior. Continúa el proyecto existente PunoRuta Viva y construye una aplicación completamente funcional utilizando la infraestructura, los servicios y los contratos de datos existentes.

Implementa exclusivamente las siguientes tres funcionalidades:

## F01. Visualización de recorridos de combis y micros

- Mostrar un mapa interactivo de Puno.
- Dibujar los recorridos mediante polilíneas.
- Identificar cada línea mediante su número y color.
- Mostrar un listado de líneas disponibles.
- Permitir seleccionar, mostrar y ocultar recorridos.
- Mostrar los paraderos correspondientes a cada línea.

## F02. Buscador de origen y destino

- Incorporar un buscador con dos campos: origen y destino.
- Permitir seleccionar ambos puntos directamente sobre el mapa.
- Identificar los paraderos más cercanos.
- Recomendar las líneas que permitan llegar al destino respetando el sentido del recorrido.
- Mostrar dónde subir y dónde bajar.
- Resaltar el recorrido recomendado en el mapa.
- Considerar los bloqueos activos al recomendar líneas.
- Informar cuando no exista un recorrido disponible.

## F03. Gestión de bloqueos de vías

- Incorporar acceso para personal autorizado mediante Supabase Auth.
- Permitir seleccionar un tramo de vía directamente sobre el mapa.
- Registrar el motivo y la duración del bloqueo.
- Mostrar los tramos bloqueados en rojo.
- Mostrar el tiempo restante del bloqueo.
- Liberar automáticamente los bloqueos vencidos.
- Permitir su liberación manual.
- Actualizar los bloqueos mediante Supabase Realtime.
- Impedir que ciudadanos no autorizados puedan crear o modificar bloqueos.

## Diseño de interfaz

Construye una interfaz moderna, profesional, intuitiva y adaptable a computadoras y celulares.

El mapa debe ser el elemento principal de la aplicación. Utiliza un panel lateral para el buscador y las líneas disponibles, y un acceso diferenciado para los operadores.

Evita interfaces genéricas, elementos decorativos innecesarios y funcionalidades ajenas al alcance.

## Datos y funcionamiento

Utiliza los servicios de Supabase existentes.

Si las migraciones remotas todavía no están aplicadas, implementa un modo de demostración explícito utilizando los datos ficticios existentes en el seed, de manera que podamos probar las tres funcionalidades localmente.

En modo demostración, identifica claramente los recorridos ficticios y las operaciones simuladas. No confundas este modo con el sistema real ni debilites las políticas de seguridad de Supabase.

## Validación y Git

- Comprueba las tres funcionalidades en el navegador.
- Ejecuta npm run build y npm run lint.
- Corrige los errores encontrados.
- Registra este prompt en docs/PROMPTS.md.
- Realiza commits independientes por cada funcionalidad completada.
- Ejecuta git push origin main.

No te limites a generar un plan. Implementa directamente las funcionalidades y deja la aplicación lista para probar.

Al finalizar, informa qué funciona realmente, qué está simulado y qué configuraciones quedan pendientes.
```

## Ampliación a 20 líneas de demostración

```text
Amplía los datos de demostración de PunoRuta Viva a exactamente 20 líneas de transporte público.

## Requisitos de los datos

- Identificar las líneas desde la 01 hasta la 20.
- Asignar un color visualmente distinguible a cada línea.
- Crear recorridos ficticios geográficamente coherentes con las calles de Puno.
- Distribuir los recorridos entre el centro, norte, sur y periferia de la ciudad.
- Incorporar entre 10 y 20 paraderos por línea.
- Utilizar ubicaciones reconocibles de Puno como referencias geográficas.
- Incorporar recorridos de ida y vuelta.
- Permitir que varias líneas compartan paraderos y tramos físicos.
- Evitar recorridos que atraviesen el lago Titicaca, edificios o zonas sin vías transitables.
- Identificar claramente todos los recorridos como datos de demostración, no como rutas oficiales.

## Integración funcional

- Las 20 líneas deben aparecer en el listado y poder visualizarse individualmente.
- El buscador de origen y destino debe consultar las 20 líneas.
- Deben existir varias alternativas de transporte entre diferentes puntos.
- Los bloqueos deben afectar a todas las líneas que compartan el tramo bloqueado.
- El buscador debe ofrecer alternativas cuando una línea esté afectada por un bloqueo.
- Mantener sincronizados los datos del modo demostración y supabase/seed.sql.

## Validación

- Comprueba que existan exactamente 20 líneas.
- Verifica que los recorridos se dibujen correctamente.
- Comprueba diferentes consultas de origen y destino.
- Prueba bloqueos sobre tramos compartidos.
- Ejecuta npm run build y npm run lint.
- Mantén el diseño actual y las funcionalidades existentes.
- Registra este prompt en docs/PROMPTS.md.

Realiza un commit con el mensaje:

feat: ampliar datos de demostracion a 20 lineas de transporte

Ejecuta git push origin main.

Implementa directamente los cambios y comprueba su funcionamiento en el navegador. No ejecutes modificaciones en Supabase remoto sin autorización.
```
