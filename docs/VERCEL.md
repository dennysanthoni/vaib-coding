# Despliegue en Vercel

## Preparar Supabase

Para que el mapa de demostración muestre recorridos, revisa y aplica `001_initial_schema.sql` y `002_paraderos_cercanos.sql` en orden. En el entorno de demostración aplica también `seed.sql`. Verifica que Data API esté habilitada y que exponga `public`. El [procedimiento de base de datos](DATABASE.md) incluye los pasos y el diagnóstico de errores de caché de esquema.

## Importar el repositorio y desplegar

1. En Vercel, importa el [repositorio de GitHub](https://github.com/dennysanthoni/vaib-coding) en la cuenta del equipo. Selecciona la raíz del repositorio y usa `main` como rama de producción.
2. Selecciona Node.js 24.x en la configuración del proyecto. [vercel.json](../vercel.json) fija el preset Vite, `npm ci`, `npm run build` y el directorio de salida `dist`.
3. En **Settings → Environment Variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en Production y en Preview si se usa. Ambas deben corresponder al mismo proyecto Supabase por entorno. El [README](../README.md#variables-de-entorno) indica dónde obtenerlas.
4. Despliega el commit de `main`. Si cambias variables, genera un nuevo despliegue para que Vite las incorpore en la compilación.
5. Abre la URL del despliegue y verifica que el mapa esté centrado en Puno. En el entorno con seed, comprueba que aparezcan las líneas ficticias y que la lectura de `linea_tramos` devuelva filas con geometrías. Si la API responde `PGRST205` o `PGRST202`, comprueba el proyecto seleccionado, las migraciones y los esquemas expuestos.

Referencias de Vercel para [Vite](https://vercel.com/docs/frameworks/frontend/vite), [despliegue desde Git](https://vercel.com/docs/git) y [variables de entorno](https://vercel.com/docs/environment-variables).
