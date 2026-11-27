# Base de datos

La [migración inicial](../supabase/migrations/001_initial_schema.sql) requiere PostgreSQL 15 o posterior, Supabase Auth, la publicación `supabase_realtime` y PostGIS en el esquema `extensions`. Si PostGIS ya está instalado en otro esquema, detén la aplicación y revisa las referencias antes de migrar.

## Relaciones

| Objeto | Responsabilidad |
| --- | --- |
| `lineas` | Catálogo de combis y micros con número único y color hexadecimal. |
| `paraderos` | Punto WGS 84 con índice GiST sobre su conversión a geography para consultas de distancia en metros. |
| `tramos` | Segmentos físicos compartidos con geometría LineString WGS 84 e índice GiST. |
| `linea_paraderos` | Paraderos de cada línea, ordenados por sentido. |
| `linea_tramos` | Tramos de cada línea, ordenados por sentido. `invertido` indica que se recorre el segmento en dirección opuesta a sus coordenadas. |
| `bloqueos` | Intervalo de cierre y marca de liberación manual, vinculados a un tramo. |
| `perfiles` | Rol por usuario de Supabase Auth, vinculado a `auth.users`. |

Las tablas de relación usan la clave compuesta `(linea_id, sentido, orden)`, por lo que una línea circular puede repetir paraderos o tramos. El importador futuro deberá garantizar la continuidad de los recorridos y reutilizar el mismo `tramo_id` para todas las líneas que comparten esa vía. Si un bloqueo afecta varios tramos, se registra un bloqueo por tramo. Para obtener las líneas afectadas, une `bloqueos_activos` con `linea_tramos` por `tramo_id` y elimina duplicados por línea y sentido cuando corresponda.

## Acceso y ciclo de vida

- `anon` y `authenticated` pueden leer el catálogo y los bloqueos. El historial de bloqueos es público para permitir que Realtime entregue las liberaciones. Usa mensajes aptos para publicación en `motivo`.
- Un usuario autenticado puede leer su perfil. Solo una operación administrativa privilegiada puede escribir perfiles. La cuenta nueva carece de permisos de operador hasta que se le asigne explícitamente ese rol.
- Un operador puede crear bloqueos y liberar cierres vigentes o cancelar cierres programados antes de que venzan. Los permisos por columna y RLS impiden cambiar el tramo, el motivo o el intervalo después de crear el bloqueo. El trigger fija la hora de liberación en PostgreSQL. El cliente carece de permisos de borrado.
- `bloqueos_activos` usa RLS del invocador y el reloj de PostgreSQL. Un bloqueo está activo durante `[inicia_en, vence_en)` si `liberado_en` es nulo. El vencimiento conserva el historial y ocurre al consultar la vista, sin tareas programadas.
- Realtime publica inserciones y actualizaciones de `public.bloqueos`. El paso del tiempo por sí solo no genera un evento. El consumidor debe volver a consultar la vista al llegar el siguiente inicio o vencimiento, al reconectar y después de cambios recibidos.

## Aplicación después de la revisión

1. En un entorno de pruebas, verifica que PostGIS esté ausente o instalado en `extensions`, que la publicación `supabase_realtime` exista y que los nombres de la migración estén disponibles.
2. Ejecuta [001_initial_schema.sql](../supabase/migrations/001_initial_schema.sql) y [002_paraderos_cercanos.sql](../supabase/migrations/002_paraderos_cercanos.sql) en orden y una sola vez como rol administrativo. Si el proyecto usa Supabase CLI, aplica las migraciones mediante ese flujo para registrar las versiones. En el editor SQL, ejecuta cada archivo completo por separado. Verifica que Data API esté habilitada y que `public` esté entre los esquemas expuestos.
3. Ejecuta [seed.sql](../supabase/seed.sql) solo en un entorno de demostración. Los UUID fijos permiten repetir la carga sin duplicar filas. Una segunda ejecución conserva las fechas existentes. El seed no crea cuentas ni operadores. Si cargaste el seed anterior de dos líneas, el nuevo retira únicamente sus filas con UUID conocidos y es_demo activo. Una referencia ajena a esas filas puede impedir el reemplazo y revierte toda la transacción. El modo local usa `src/lib/catalogo-demo.json`. Después de editarlo, ejecuta `node scripts/generar-seed-demo.mjs` para regenerar `supabase/seed.sql`. Usa `node scripts/generar-seed-demo.mjs --check` para verificar la sincronización.
4. Crea o identifica una cuenta de Auth y asigna el rol desde el editor SQL o un backend administrativo. Sustituye `<UUID de Auth>` por el identificador de esa cuenta.

   ```sql
   insert into public.perfiles (usuario_id, rol)
   values ('<UUID de Auth>', 'operador')
   on conflict (usuario_id) do update set rol = excluded.rol;
   ```

5. Si tras aplicar el SQL persisten `PGRST205` o `PGRST202`, verifica el esquema expuesto y solicita desde el editor SQL una recarga de caché con `notify pgrst, 'reload schema';`.
6. Comprueba en Supabase real las lecturas anónimas, el rechazo a un usuario sin rol, la creación y liberación con un operador, el vencimiento y la recepción de eventos Realtime antes de aplicar en producción.

Referencias de Supabase para [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) y [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).
