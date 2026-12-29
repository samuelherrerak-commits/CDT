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

## Lo que falta
- Almacenamiento (Storage) para audios, imágenes y PDFs de las consignas y para las evidencias.
- Avisos con OneSignal desde Edge Functions y recordatorios programados (`pg_cron`). La clave de OneSignal irá como secreto de la función, nunca en el repositorio.
- Inscripción por enlace o código (una función que valide el código y cree la inscripción).
- Certificado y resumen final.
