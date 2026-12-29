# Centro MTH

> **Nota:** el Centro MTH (retos, actividades diarias y su progreso) ya corre sobre **Supabase**: ver `supabase/LEEME.md`. El backend de Google Sheets (`apps-script/`) solo sigue para *La contabilidad de tu tiempo* y su panel, que piden su propio acceso dentro del Centro.

**Variables de entorno del sitio:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` (públicas), `VITE_ONESIGNAL_APP_ID` (público) y, solo para la contabilidad, `VITE_API_URL`. Ver `.env.example`.

**Latido de Supabase:** el plan gratuito pausa el proyecto tras 7 días sin actividad. `apps-script/Latido.gs` lo evita; se puede pegar en el mismo proyecto de Apps Script de la contabilidad (no choca con los nombres de `Code.gs`). Instrucciones al inicio del archivo.

Sitio estático (React + Vite + Tailwind + Framer Motion) donde viven todos los ejercicios del curso de Medición y Talento Humano. Cada persona entra con una sola cuenta y ve sus ejercicios, los avisos del profesor y su progreso. Backend: Google Apps Script sobre una hoja de cálculo. Notificaciones: OneSignal.

Ejercicios hoy: **La contabilidad de tu tiempo** (`src/ejercicios/contabilidad`).

## 1. Backend (Google Sheets + Apps Script)
1. Crea una hoja de cálculo nueva → **Extensiones → Apps Script**.
2. Crea **dos archivos** con el contenido de `apps-script/Code.gs` y `apps-script/Centro.gs` (el segundo, con el botón **+ → Secuencia de comandos**).
3. Ejecuta la función `setup` (autoriza los permisos). Crea las pestañas `Usuarios`, `Registros`, `Sueno`, `Ejercicios` y `Anuncios`. Si actualizas desde una versión anterior, vuelve a ejecutarla (no borra datos).
4. **Configuración del proyecto → Propiedades de la secuencia de comandos**: cambia `CODIGO_ACCESO` por el código que el profesor dará a los alumnos.
5. **Implementar → Nueva implementación → Aplicación web**: ejecutar como *Yo*, acceso *Cualquier persona*. Copia la URL que termina en `/exec`.
   > Cada cambio en los archivos requiere **Implementar → Administrar implementaciones → Editar → Nueva versión**.

## 2. Notificaciones con OneSignal
1. En OneSignal: **New App** → nombre "MTH" → plataforma **Web** → *Typical Site*. En *Site URL* pon la dirección del sitio en Render (https). Deja el *Service Worker* en sus valores por defecto: la app ya carga el suyo.
2. **Settings → Keys & IDs**: copia el **App ID** y la **REST API Key**.
3. **Render → Environment**: agrega `VITE_ONESIGNAL_APP_ID` = el App ID, y vuelve a desplegar.
4. **Apps Script → Propiedades de la secuencia de comandos**, agrega:
   - `ONESIGNAL_APP_ID`: el App ID.
   - `ONESIGNAL_API_KEY`: la REST API Key. **Es secreta**: solo va aquí, nunca en Render ni en GitHub.
   - `SITIO_URL`: la dirección del sitio (para que cada aviso abra la pantalla correcta).
   - `TIMEZONE` (opcional): zona horaria del curso, p. ej. `America/Caracas`.
5. Ejecuta **una vez** la función `instalarRecordatorios` (crea el disparador que revisa cada 30 min y manda los recordatorios aunque la app esté cerrada).
6. Cada persona toca **Activar** en el aviso del inicio. En iPhone la app debe estar instalada en la pantalla de inicio (iOS 16.4 o superior).

Qué se envía:
- **Anuncios del profesor** (panel → Anuncios): al grupo completo o solo a alumnos.
- **Ejercicio nuevo** (panel → Ejercicios): al publicar uno, con la casilla de avisar.
- **Recordatorios de La contabilidad de tu tiempo** (automáticos): "¿qué hiciste de 9:30 a 10:00?" a quien no lo registró y está despierto según su horario habitual, "buenos días" a la hora de despertar y aviso de acostarse. Sin OneSignal siguen funcionando los avisos locales, pero solo con la app abierta.

## 3. Frontend en local
```bash
cp .env.example .env     # VITE_API_URL (URL /exec) y VITE_ONESIGNAL_APP_ID
npm install
npm run dev
```

## 4. Despliegue en Render: proyecto alternativo "Centro MTH"
El `render.yaml` de esta rama es un Blueprint que crea un **proyecto nuevo** en Render ("Centro MTH", entorno "pruebas") con un sitio estático `centro-mth`. Es un servicio aparte: no toca el sitio de la contabilidad que ya está en producción.

**Antes: un backend de pruebas.** El Centro usa acciones nuevas (`hub`, anuncios, ejercicios) que el Apps Script de producción todavía no tiene. No lo apuntes a producción: haz una copia.
1. En Google Sheets: **Archivo → Hacer una copia** de la hoja de producción (la copia incluye su Apps Script).
2. En la copia, abre **Extensiones → Apps Script** y reemplaza el contenido por `Code.gs` y agrega `Centro.gs` (archivos de la carpeta `apps-script/` de esta rama).
3. Ejecuta `setup`, pon `CODIGO_ACCESO` en las propiedades y **Implementar → Nueva implementación → Aplicación web** (*Yo* / *Cualquier persona*). Copia la URL `/exec`.

**Crear el Blueprint:**
1. Render → **New → Blueprint** → elige este repositorio → rama **`claude/centro-mth`** (ruta del Blueprint: `render.yaml`).
2. Render pide los valores de `VITE_API_URL` (la URL `/exec` de la **copia**) y `VITE_ONESIGNAL_APP_ID` (puede ir vacío hasta tener la app de OneSignal). → **Apply**.
3. Al terminar el primer despliegue, abre la dirección que Render asigna (`https://centro-mth….onrender.com`).

> Si Render no pide las variables (o las deja vacías): servicio `centro-mth` → **Environment** → agrégalas a mano → **Save, rebuild and deploy**. Funciona igual.

**Con la dirección ya conocida:**
- En Apps Script (copia) agrega `SITIO_URL` = esa dirección.
- En OneSignal, usa esa misma dirección como *Site URL* de la app (sección 2).
- Ejecuta `instalarRecordatorios` una vez.

**Notas**
- Se reconstruye solo al hacer push a `claude/centro-mth`; los cambios que solo tocan `apps-script/`, `video/` o el README no lo disparan (acuérdate de que el backend se publica a mano en Apps Script).
- La versión de Node está fijada en `.node-version` (22.22.0): sin eso Render usaría su versión más reciente.
- El service worker (`/sw.js`) se sirve sin caché; sin eso los cambios tardan en llegar a los teléfonos.
- **Pasar a producción más adelante:** cuando todo esté probado, se integra la rama, se apunta `VITE_API_URL` al Apps Script de producción (con `Centro.gs` ya agregado y publicado) y se mueve o reemplaza el servicio actual. Pídelo cuando llegue el momento.

## Probar el backend sin Google
`node apps-script/prueba-backend.cjs` ejecuta `Code.gs` y `Centro.gs` contra una hoja simulada (roles, anuncios, ejercicios, envío a OneSignal y recordatorios).

## Agregar un ejercicio nuevo
- **Si vive en otro sitio:** en el panel → Ejercicios → *Nuevo ejercicio*, con su enlace externo. Aparece como acceso directo en el inicio.
- **Si va dentro de la app:** crea su pantalla en `src/ejercicios/<id>/`, regístrala en `src/ejercicios/index.js` con el mismo `<id>` y publícalo desde el panel (con aviso a los alumnos si quieres).

## Sueño y días de 24 h
- Al crear la cuenta se pide el horario habitual de sueño (se edita con el ícono de luna). Con él se avisa cuando toca acostarse y despertar.
- Cada mañana se pregunta "¿cuánto dormiste?" (hora de dormir y de despertar). Los bloques anteriores a despertar cuentan como sueño y no se piden.
- Los bloques que caen dentro del sueño anotado no se piden; el resto del día se registra normal. El estado de resultados suma sueño + bloques registrados + sin registrar, y cada día suma exactamente 24 h.
- Los avisos de cada 30 min solo llegan mientras la persona está despierta según su horario habitual.

## Restablecer la contraseña de un alumno
1. En la hoja **Usuarios**, borra **solo la celda de la columna D (HashPassword)** del alumno.
2. Cuando el alumno intente entrar, la app le pedirá crear una contraseña nueva (con el código de acceso del curso). Listo.
Mientras la celda esté vacía, la cuenta queda pendiente; las sesiones que el alumno ya tenía abiertas siguen activas.

## Módulo de administrador (profesor/a)
1. En la hoja **Usuarios**, columna **Rol** (H), elige el rol de cada persona en la lista desplegable. Vacío o cualquier otro valor es `alumno`; las cuentas nuevas nacen como `alumno`.
   - `alumno`: registra y cuenta en las estadísticas.
   - `profesor`: registra sus propias actividades pero **no cuenta como alumno** (ni en el panel ni en los CSV). No ve el panel.
   - `administrador`: como profesor, y además entra al panel de administración.
2. Esa persona entra con su cuenta normal (créala con el código de acceso) y aterriza en el **Panel del grupo**. Desde ahí también puede ir a "Mi registro".
3. El panel tiene menú lateral (pestañas arriba en pantallas chicas) con tres secciones:
   - **Resumen:** estado del grupo, quién requiere atención, actividad por día, promedio de horas y avance hacia la meta (7, 14 y 21 días completos).
   - **Alumnos:** tabla con búsqueda, filtros (todos, necesitan atención, al día, contraseña por recrear) y columnas ordenables. Un clic abre la ficha del alumno.
   - **Exportar:** CSV de registros y de sueño (semana o todo el curso).
   - **Ficha del alumno:** avance del curso día por día, y pestañas Resultados, Bitácora (lo que anotó) y Sueño; restablecer contraseña y exportar sus registros.
El rol se lee de la hoja en cada petición, así que quitar `administrador` le quita el acceso de inmediato. El permiso se verifica siempre en el servidor; las cuentas de administrador no aparecen en la lista de alumnos.

## Notas
- Las contraseñas se guardan con sal + hash (nunca en texto plano) y la sesión es un token firmado (HMAC) de 90 días que se renueva con cada uso.
- Registrarse requiere el `CODIGO_ACCESO`, así solo entran los alumnos de la clase.
- Los recordatorios (:00 y :30) funcionan con la app abierta o instalada como PWA en segundo plano. Con la app totalmente cerrada haría falta Web Push con servidor, que rompe el enfoque 100 % estático. En iPhone hay que "Añadir a pantalla de inicio" primero.

## Video explicativo
`video/la-contabilidad-de-tu-tiempo.mp4` (1920×1080, 2 min, sin audio). El código fuente es `video/index.html` (animación determinista) y `video/render.mjs` (renderiza los cuadros; luego `ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p out.mp4`). Las capturas del portal están en `video/assets/`.
