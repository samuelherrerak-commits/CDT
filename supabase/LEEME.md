# Base de datos del classroom MTH (Supabase)

Esquema de Postgres para los retos, las etapas, las actividades diarias, las inscripciones y las entregas, con seguridad por fila (RLS).

- `migrations/`: el esquema. Se aplica en orden.
- `seed.sql`: el Reto de la Gratitud 2026 (3 etapas, 15 actividades con contenido). Se genera con `python3 supabase/generar-seed.py` desde `maqueta/reto-gratitud.json`.
- `pruebas/`: 57 pruebas contra un Postgres local (PGlite). `cd supabase/pruebas && npm i && npm test`.

## Cómo está pensado
Reto → etapas (subretos) → actividades (una por día). Persona → inscripción (con su fecha de inicio) → entregas (lo que escribe cada día).

| Rol | Puede |
|---|---|
| `alumno` | Ver los retos publicados; **solo las actividades de los días que ya le tocan**; guardar y completar sus entregas |
| `profesor` | Crear y editar **sus** retos; ver las inscripciones y entregas de sus retos; comentar entregas |
| `admin` | Todo; cambia roles con `admin_cambiar_rol()` y activa o desactiva cuentas |

Reglas de seguridad que cubren las pruebas:
- Un alumno no puede leer las actividades de días futuros, ni por consulta directa. El día se calcula en el servidor (zona `America/Caracas` por defecto, configurable por reto).
- No puede cambiarse el rol, escribirse el comentario del profesor, inscribirse solo ni entregar a nombre de otra persona.
- Un profesor no ve nada de los retos de otro.
- Sin iniciar sesión no se lee nada.

Decisiones tomadas (se pueden cambiar): cada persona empieza el reto en **su** fecha de inscripción (`modo_inicio = individual`), con la opción de cohorte con fecha fija. El día se desbloquea a las 00:00; `hora_publicacion` solo sirve para los avisos. Un reto terminado sigue siendo visible (el día se queda en el último).

## Estado
- **Proyecto creado y con el esquema aplicado:** `MTH` (`lksavsafgkvkjelkseqa`, región us-east-1, cuenta de Supabase propia de MTH). Tiene el Reto de la Gratitud cargado.
- Verificado en el servidor real: sin sesión no se lee ninguna tabla ni se llaman las funciones internas; una cuenta sin inscripción ve el reto en el catálogo pero 0 actividades.
- **Latido:** `apps-script/Latido.gs` llama una vez al día a `latido()` para que el plan gratuito no pause el proyecto (se pausa tras 7 días sin actividad).

## Acceso y usuarios
- **Google y correo:** el sitio usa Supabase Auth. Con Google el correo llega verificado; con correo y contraseña hay que confirmarlo.
- **Usuarios de la contabilidad del tiempo:** viven en la tabla `invitados` (correo, nombre, rol, horario de sueño). **Las contraseñas no se importan** (los hashes de la hoja no sirven en Supabase). La primera vez que la persona confirma su correo, el servidor le aplica su rol y su horario. Si no está en `invitados`, entra como alumno.
- Por seguridad el rol de una invitación **solo se aplica con el correo verificado**: así nadie puede registrarse con el correo de la administradora y quedarse con su rol.
- `invitados` no tiene permisos para nadie desde internet (solo el servidor la lee). Los datos reales no están en el repositorio.
- **Unirse a un reto:** `retos.abierto = true` deja que cualquier persona con cuenta se una (`unirme_al_reto`); la inscripción empieza ese mismo día. Si es `false`, solo el administrador o el profesor del reto inscriben.

## Productos, landing y pagos
- **Producto** = lo que aparece en la landing y se compra o se regala. Cada uno desbloquea un reto (`productos.reto_id`). Se publican con `publicado = true`.
- **Visitantes (sin sesión)** solo leen las columnas públicas: título, resumen, descripción, precio, beneficios y temario. Las instrucciones de pago y el `reto_id` solo las ve quien ya inició sesión.
- **Gratis** (`precio_centavos = 0`): la persona toca "Unirme gratis" (`reclamar_gratis`) y queda inscrita.
- **De pago:** la persona paga por fuera (pago móvil, Zelle, transferencia…), reporta método y referencia (`crear_pedido`) y queda **pendiente**. El **monto lo fija el servidor** a partir del producto; el navegador nunca envía un precio. Una referencia no se puede usar dos veces.
- **Aprobación:** solo el rol `admin` (no el profesor) resuelve pedidos (`resolver_pedido`) desde `/gestion/pedidos`. Aprobar inscribe a la persona; rechazar le permite intentarlo de nuevo.
- **Editar el catálogo** hoy es por SQL o el editor de tablas de Supabase (`productos`): precio, `instrucciones_pago`, `portada_url`, `publicado`. Falta una pantalla para hacerlo desde el sitio.
- `retos.abierto` quedó cerrado: ya no se entra a un reto directamente, solo a través de un producto.
- Para integrar una pasarela de pago (Stripe, PayPal, etc.) un webhook en una Edge Function debe llamar a la misma lógica de `resolver_pedido` al confirmarse el cobro.

## Cargar o actualizar el contenido del Reto de la Gratitud
- **Proyecto nuevo:** `seed.sql` crea el reto, sus etapas, las 21 actividades (con láminas y audios) y el producto.
- **Proyecto que ya tiene el reto:** pega `actualizar-reto-gratitud.sql` en el SQL Editor. Actualiza los días que existen, crea los que faltan y quita solo los que ya no están y nadie ha entregado. No toca inscripciones ni entregas, y se puede repetir. Ojo: las respuestas guardadas por posición de paso pueden no coincidir con los pasos nuevos de un día que ya hizo alguien.
- Ambos se generan con `python3 supabase/generar-seed.py`.

## Avisos diarios (OneSignal)
Cada persona se identifica en OneSignal con su correo (`external_id`) al abrir el sitio. Dos veces al día `pg_cron` llama a la función Edge `avisos-diarios`, que pide a la base (`usuarios_para_aviso()`, solo para `service_role`) a quién le toca y no ha terminado, y manda un aviso por persona con su día y su racha. El aviso abre `/retos/<reto>/hoy`.
- **7:00 a.m. Caracas:** "Día N: título. Ya está lista tu actividad de hoy."
- **7:00 p.m. Caracas:** solo a quien aún no hizo su día.

Estado en el proyecto MTH: función `avisos-diarios` desplegada, `pg_cron` programado (7 a.m. y 7 p.m. de Caracas) y probado de punta a punta. Para montarlo en otro proyecto:
1. Aplica las migraciones `20261230000002` (a quién avisar), `20261230000003` (secreto de la llamada) y `20261230000004` (clave de OneSignal en el vault).
2. Activa `pg_cron` y `pg_net`, y ejecuta `supabase/avisos/programar.sql`. El secreto de la llamada lo genera la propia base en el vault; nadie lo ve.
3. Guarda la clave REST de OneSignal **o** como secreto de la función (`ONESIGNAL_API_KEY`, en el panel) **o** en el vault: `select vault.create_secret('<clave>', 'onesignal_api_key');`. Nunca en el repositorio.
4. Despliega `supabase/functions/avisos-diarios` sin verificación de JWT (la protege el secreto del vault).
5. Prueba: `select net.http_post(...)` como en `programar.sql`, y lee la respuesta en `net._http_response` **en otra consulta** (pg_net envía al terminar la transacción). Responde `enviados`, `sin_dispositivo` (la persona no tiene notificaciones activadas) y `fallidos`.
Pruebas: `node --test supabase/functions/avisos-diarios/enviar.test.mjs` y, en `supabase/pruebas`, `npm test`.

## Lo que falta
- Inscripción por enlace o código (una función que valide el código y cree la inscripción).
- Certificado y resumen final.
- Pasar el material de pago a Supabase Storage con enlaces firmados.

## Panel de gestión (`/gestion`)

Un solo panel para el equipo. El **administrador** gestiona todo; el **profesor** solo lo suyo (retos donde es coach). Lo hace cumplir la base de datos (RLS), no la pantalla.

| Sección | Qué hace | Quién |
|---|---|---|
| Resumen | Cifras y retos | admin, profesor |
| Constructor | Calendario de días; por día: mensaje, medios (imagen, audio, video, PDF, enlace) y pasos; borrador/publicado; publicar todos | admin, profesor |
| Participantes | Quién está en el reto, su avance y si va al día; agregar por correo; sacar o volver a agregar | admin, profesor |
| Anuncios | Publicar un anuncio y, si se quiere, notificarlo por push (OneSignal) | admin; el profesor solo a sus retos |
| Catálogo | Precio, duración, descripción y publicación de cada reto a la venta | admin |
| Pagos | Aprobar o rechazar pagos | admin |

- **Agregar por correo** solo funciona con quien ya entró al portal alguna vez (su perfil existe).
- **Cambiar el orden o quitar pasos** de un día que ya tiene respuestas las descoloca (se guardan por posición); el constructor avisa antes de guardar.
- **Notificar un anuncio:** función Edge `enviar-anuncio` (migración `20261230000005_gestion.sql`). Comprueba con la sesión de quien llama si puede (`puede_anunciar`), toma los destinatarios en el servidor (`destinatarios_anuncio`) y usa la clave de OneSignal del vault. Solo devuelve conteos, nunca correos. `push_enviado` solo lo escribe el servidor.
- La contabilidad del tiempo conserva su panel anterior en `/admin` (usa Apps Script).
