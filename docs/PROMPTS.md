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
