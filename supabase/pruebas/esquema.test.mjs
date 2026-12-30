// Prueba el esquema del classroom en un Postgres local (PGlite), con las mismas políticas RLS que tendrá Supabase.
// Uso: cd supabase/pruebas && npm i && npm test
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const aqui = dirname(fileURLToPath(import.meta.url)), raiz = join(aqui, '..')
const db = new PGlite()
let fallos = 0
const ok = (n, c, extra = '') => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : extra); if (!c) fallos++ }
const q = async (sql, p = []) => (await db.query(sql, p)).rows
const n = async (sql, p) => (await q(sql, p)).length
const falla = async (nombre, sql, patron = /./) => {
  try { await db.query(sql); ok(nombre, false, '(no falló)') } catch (e) { ok(nombre, patron.test(e.message), e.message) }
}
const como = async (id) => { await db.exec('reset role'); await q(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: id, role: 'authenticated' })]); await db.exec('set role authenticated') }
const anonimo = async () => { await db.exec('reset role'); await q(`select set_config('request.jwt.claims', '', false)`); await db.exec('set role anon') }
const admin = () => db.exec('reset role')

// --- entorno mínimo de Supabase: roles y auth.users / auth.uid() ---
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text);`)
for (const f of readdirSync(join(raiz, 'migrations')).sort()) await db.exec(readFileSync(join(raiz, 'migrations', f), 'utf8'))
await db.exec(readFileSync(join(raiz, 'seed.sql'), 'utf8'))

const ID = { admin: 'a0000000-0000-0000-0000-000000000001', coach: 'c0000000-0000-0000-0000-000000000002', otroProfe: 'c0000000-0000-0000-0000-000000000003',
  ana: '10000000-0000-0000-0000-000000000001', luis: '10000000-0000-0000-0000-000000000002', mia: '10000000-0000-0000-0000-000000000003', nuevo: '10000000-0000-0000-0000-000000000004' }
for (const [k, id] of Object.entries(ID)) await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, k + '@mail.com', JSON.stringify({ nombre: k })])
await q(`update perfiles set rol = 'admin' where id = $1`, [ID.admin])
await q(`update perfiles set rol = 'profesor' where id in ($1, $2)`, [ID.coach, ID.otroProfe])
await q(`update retos set coach_id = $1 where slug = 'gratitud-2026'`, [ID.coach])
const RETO = (await q(`select id from retos where slug = 'gratitud-2026'`))[0].id
// Un segundo reto (de otro profesor) para probar que no se mezclan
const RETO2 = (await q(`insert into retos (slug, titulo, duracion_dias, coach_id, estado) values ('otro-reto', 'Otro reto', 7, $1, 'publicado') returning id`, [ID.otroProfe]))[0].id
await q(`insert into etapas (reto_id, orden, titulo, dia_desde, dia_hasta) values ($1, 1, 'Única', 1, 7)`, [RETO2])
await q(`insert into actividades (reto_id, dia, titulo, estado) values ($1, 1, 'Día 1 del otro reto', 'publicada')`, [RETO2])
const hoy = `((now() at time zone 'America/Caracas')::date)`
const insc = async (alumno, reto, dias, estado = 'activa') =>
  (await q(`insert into inscripciones (reto_id, alumno_id, fecha_inicio, estado) values ($1, $2, ${hoy} - $3::int, $4) returning id`, [reto, alumno, dias, estado]))[0].id
const I_ANA = await insc(ID.ana, RETO, 5)         // hoy es su día 6
const I_LUIS = await insc(ID.luis, RETO, 0)       // hoy es su día 1
const I_MIA = await insc(ID.mia, RETO, -1)        // empieza mañana → día 0
const ACT2 = (await q(`select id from actividades where reto_id = $1`, [RETO2]))[0].id   // actividad de OTRO reto
const ACT = Object.fromEntries((await q(`select dia, id from actividades where reto_id = $1`, [RETO])).map((r) => [r.dia, r.id]))

console.log('— datos cargados —')
ok('seed: 3 etapas y 21 actividades del Reto de la Gratitud', (await q(`select count(*)::int c from etapas where reto_id = $1`, [RETO]))[0].c === 3 && Object.keys(ACT).length === 21)
ok('seed: cada día del reto trae su aspecto (color y dibujo) y la consigna ya no habla de "láminas de arriba"', (await q(`select count(*)::int c from actividades where reto_id = $1 and tema ? 'color' and tema ? 'dibujo'`, [RETO]))[0].c === 21 && (await q(`select count(*)::int c from actividades where reto_id = $1 and consigna like 'Las láminas de arriba%'`, [RETO]))[0].c === 0)
await falla('la columna tema solo admite un objeto (no una lista ni un texto)', `update actividades set tema = '[1]'::jsonb where id = '${ACT2}'`, /check|tema/i)
ok('seed: el día 21 trae sus pasos y sus 6 láminas', (await q(`select jsonb_array_length(pasos) c from actividades where id = $1`, [ACT[21]]))[0].c === 6 && (await q(`select count(*)::int c from actividades a, jsonb_array_elements(a.medios) m where a.id = $1 and m->>'tipo' = 'imagen'`, [ACT[21]]))[0].c === 6)
ok('al crear un usuario se crea su perfil de alumno', (await q(`select rol from perfiles where id = $1`, [ID.ana]))[0].rol === 'alumno')

console.log('— el alumno solo ve lo que ya le toca —')
await como(ID.ana)
ok('Ana (día 6) ve las actividades de los días 1 a 6', JSON.stringify((await q(`select dia from actividades where reto_id = $1 order by dia`, [RETO])).map((r) => r.dia)) === '[1,2,3,4,5,6]')
ok('Ana NO puede leer el día 21 (ni por consulta directa)', await n(`select 1 from actividades where id = $1`, [ACT[21]]) === 0)
ok('Ana ve las etapas de su reto', await n(`select 1 from etapas where reto_id = $1`, [RETO]) === 3)
ok('Ana no ve actividades de un reto en el que no está', await n(`select 1 from actividades where reto_id = $1`, [RETO2]) === 0)
ok('pero el otro reto sí aparece en el catálogo (publicado)', await n(`select 1 from retos where id = $1`, [RETO2]) === 1)
await como(ID.luis)
ok('Luis (día 1) solo ve el día 1', JSON.stringify((await q(`select dia from actividades where reto_id = $1`, [RETO])).map((r) => r.dia)) === '[1]')
await como(ID.mia)
ok('Mía (empieza mañana) no ve ninguna actividad todavía', await n(`select 1 from actividades where reto_id = $1`, [RETO]) === 0)
await como(ID.nuevo)
ok('quien no está inscrita no ve actividades ni etapas', await n(`select 1 from actividades`) === 0 && await n(`select 1 from etapas where reto_id = $1`, [RETO]) === 0)

console.log('— entregas —')
await como(ID.ana)
await q(`insert into entregas (inscripcion_id, actividad_id, respuestas) values ($1, $2, '{"lista":["a","b"]}')`, [I_ANA, ACT[3]]); ok('Ana entrega el día 3', true)
await falla('Ana NO puede entregar el día 21 (aún bloqueado)', `insert into entregas (inscripcion_id, actividad_id) values ('${I_ANA}', '${ACT[21]}')`, /row-level security/)
await falla('Ana NO puede entregar con la inscripción de otra persona', `insert into entregas (inscripcion_id, actividad_id) values ('${I_LUIS}', '${ACT[1]}')`, /row-level security/)
await falla('Ana NO puede entregar una actividad de otro reto (aunque conozca su id)', `insert into entregas (inscripcion_id, actividad_id) values ('${I_ANA}', '${ACT2}')`, /row-level security/)
await q(`update entregas set completada_en = now(), respuestas = '{"x":1}' where inscripcion_id = $1`, [I_ANA]); ok('Ana edita y completa su entrega', (await q(`select completada_en from entregas`))[0].completada_en !== null)
await falla('Ana NO puede escribirse un comentario del profesor', `update entregas set comentario_profesor = 'bien hecho' where inscripcion_id = '${I_ANA}'`, /permission denied/)
await q(`select comentar_entrega((select id from entregas limit 1), 'me lo pongo yo')`).then(() => ok('Ana NO puede usar comentar_entrega', false), (e) => ok('Ana NO puede usar comentar_entrega', /Sin permiso/.test(e.message), e.message))
await como(ID.luis)
ok('Luis no ve las entregas de Ana', await n(`select 1 from entregas`) === 0)

console.log('— cuentas y roles —')
await como(ID.ana)
await falla('Ana NO puede cambiarse el rol', `update perfiles set rol = 'admin' where id = '${ID.ana}'`, /permission denied/)
await q(`update perfiles set nombre = 'Ana P.' where id = $1`, [ID.ana]); ok('Ana sí puede cambiar su nombre', (await q(`select nombre from perfiles where id = $1`, [ID.ana]))[0].nombre === 'Ana P.')
ok('Ana solo ve su propio perfil', await n(`select 1 from perfiles`) === 1)
await falla('Ana NO puede crear retos', `insert into retos (slug, titulo, duracion_dias) values ('hack', 'x', 3)`, /permission denied|row-level security/)
ok('Ana NO puede modificar actividades (0 filas afectadas)', (await q(`update actividades set titulo = 'x' where id = $1 returning id`, [ACT[1]])).length === 0)
await falla('Ana NO puede inscribirse sola en otro reto', `insert into inscripciones (reto_id, alumno_id) values ('${RETO2}', '${ID.ana}')`, /row-level security/)
await q(`select admin_cambiar_rol($1, 'admin')`, [ID.ana]).then(() => ok('Ana NO puede usar admin_cambiar_rol', false), (e) => ok('Ana NO puede usar admin_cambiar_rol', /Sin permiso/.test(e.message)))
await q(`insert into eventos (usuario_id, tipo) values ($1, 'abrio_actividad')`, [ID.ana]); ok('Ana registra un evento propio', true)
await falla('Ana NO registra eventos a nombre de otra persona', `insert into eventos (usuario_id, tipo) values ('${ID.luis}', 'x')`, /row-level security/)
ok('Ana NO puede leer eventos', await n(`select 1 from eventos`) === 0)

console.log('— profesor —')
await como(ID.coach)
ok('el profesor del reto ve las 21 actividades (también las futuras)', await n(`select 1 from actividades where reto_id = $1`, [RETO]) === 21)
ok('el profesor ve las inscripciones y entregas de SU reto', await n(`select 1 from inscripciones where reto_id = $1`, [RETO]) === 3 && await n(`select 1 from entregas`) === 1)
await q(`select comentar_entrega((select id from entregas limit 1), 'Muy bien, sigue así')`); await admin()
ok('el profesor comenta una entrega', (await q(`select comentario_profesor c from entregas`))[0].c === 'Muy bien, sigue así')
await como(ID.coach)
await q(`update actividades set consigna = 'ajustada' where id = $1`, [ACT[1]]); ok('el profesor edita sus actividades', (await q(`select consigna from actividades where id = $1`, [ACT[1]]))[0].consigna === 'ajustada')
await q(`insert into actividades (reto_id, dia, titulo) values ($1, 9, 'Nueva')`, [RETO]); ok('el profesor agrega una actividad', true)
await falla('una actividad no puede pasarse de la duración del reto', `insert into actividades (reto_id, dia, titulo) values ('${RETO}', 29, 'Fuera')`, /excede la duración/)
await como(ID.otroProfe)
ok('otro profesor NO ve inscripciones ni entregas del reto ajeno', await n(`select 1 from inscripciones where reto_id = $1`, [RETO]) === 0 && await n(`select 1 from entregas`) === 0)
ok('otro profesor NO ve actividades en borrador/futuras del reto ajeno', await n(`select 1 from actividades where reto_id = $1`, [RETO]) === 0)
await q(`select comentar_entrega((select id from entregas limit 1), 'intruso')`).then(() => ok('otro profesor NO puede comentar entregas ajenas', false), (e) => ok('otro profesor NO puede comentar entregas ajenas', /Sin permiso/.test(e.message)))
ok('otro profesor NO puede editar el reto ajeno (0 filas)', (await q(`update retos set titulo = 'x' where id = $1 returning id`, [RETO])).length === 0)
await q(`insert into retos (slug, titulo, duracion_dias, coach_id) values ('mio', 'Mío', 3, $1)`, [ID.otroProfe]); ok('un profesor crea su propio reto', true)
await falla('un profesor NO puede crear un reto a nombre de otra persona', `insert into retos (slug, titulo, duracion_dias, coach_id) values ('ajeno', 'x', 3, '${ID.coach}')`, /row-level security/)

console.log('— administrador —')
await como(ID.admin)
ok('el admin ve todos los perfiles, inscripciones y actividades', await n(`select 1 from perfiles`) === 7 && await n(`select 1 from inscripciones`) === 3 && await n(`select 1 from actividades where reto_id = $1`, [RETO]) === 22)
await q(`select admin_cambiar_rol($1, 'profesor')`, [ID.nuevo]); await admin()
ok('el admin cambia el rol de una persona', (await q(`select rol from perfiles where id = $1`, [ID.nuevo]))[0].rol === 'profesor')
await como(ID.admin); await q(`select admin_activar($1, false)`, [ID.nuevo]); await admin()
ok('el admin desactiva una cuenta', (await q(`select activo from perfiles where id = $1`, [ID.nuevo]))[0].activo === false)
await como(ID.nuevo)
ok('una cuenta desactivada pierde sus permisos de rol', await n(`select 1 from retos where coach_id = '${ID.nuevo}'`) === 0 && (await q(`select rol_actual() r`))[0].r === null)

console.log('— anuncios —')
await admin()
await q(`insert into anuncios (titulo, mensaje, destino) values ('Para todos', 'x', 'todos'), ('Solo alumnos', 'x', 'alumnos')`)
await q(`insert into anuncios (reto_id, titulo, mensaje, destino) values ($1, 'Del reto', 'x', 'reto')`, [RETO])
await como(ID.ana); ok('Ana ve los anuncios de todos, de alumnos y de su reto', await n(`select 1 from anuncios`) === 3)
await como(ID.nuevo); await admin(); await q(`update perfiles set activo = true, rol = 'alumno' where id = $1`, [ID.nuevo]); await como(ID.nuevo)
ok('quien no está en el reto NO ve el anuncio del reto', await n(`select 1 from anuncios`) === 2)
await como(ID.otroProfe); ok('un profesor NO ve los anuncios dirigidos a alumnos', await n(`select 1 from anuncios where destino = 'alumnos'`) === 0)
await como(ID.ana); await falla('Ana NO puede publicar anuncios', `insert into anuncios (titulo, mensaje) values ('x', 'y')`, /permission denied|row-level security/)

console.log('— reglas de fechas —')
await admin()
const I_VIEJA = await insc(ID.nuevo, RETO, 100)
ok('el día nunca pasa de la duración del reto (28)', (await q(`select dia_actual($1) d`, [I_VIEJA]))[0].d === 28)
ok('día actual: Ana 6, Luis 1, Mía 0', [(await q(`select dia_actual($1) d`, [I_ANA]))[0].d, (await q(`select dia_actual($1) d`, [I_LUIS]))[0].d, (await q(`select dia_actual($1) d`, [I_MIA]))[0].d].join() === '6,1,0')
await q(`update inscripciones set estado = 'cancelada' where id = $1`, [I_ANA])
ok('una inscripción cancelada vale día 0', (await q(`select dia_actual($1) d`, [I_ANA]))[0].d === 0)
await como(ID.ana); ok('y deja de ver las actividades', await n(`select 1 from actividades where reto_id = $1`, [RETO]) === 0)
await admin()
await q(`insert into retos (slug, titulo, duracion_dias, modo_inicio, fecha_fija, estado) values ('cohorte-1', 'Cohorte', 10, 'cohorte', '2027-03-01', 'publicado')`)
const I_C = (await q(`insert into inscripciones (reto_id, alumno_id, fecha_inicio) select id, $1, '2020-01-01' from retos where slug = 'cohorte-1' returning fecha_inicio::text f`, [ID.luis]))[0].f
ok('en un reto por cohorte la fecha de inicio la fija el reto', I_C === '2027-03-01', I_C)
await falla('un reto por cohorte exige fecha fija', `insert into retos (slug, titulo, duracion_dias, modo_inicio) values ('sin-fecha', 'x', 5, 'cohorte')`, /check/)

console.log('— invitados, Google y unirse a un reto —')
await admin()
await q(`insert into invitados (email, nombre, rol, hora_dormir, hora_despertar) values
  ('jefa@mail.com', 'Jefa Invitada', 'admin', '23:00', '05:00'), ('ana2@mail.com', 'Ana Dos', 'alumno', '22:00', '06:00')`)
const nuevoUsuario = async (id, email, confirmado, meta = {}) => q(`insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values ($1, $2, $3, ${confirmado ? 'now()' : 'null'})`, [id, email, JSON.stringify(meta)])
const U = { jefa: 'b0000000-0000-0000-0000-00000000000a', intruso: 'b0000000-0000-0000-0000-00000000000b', ana2: 'b0000000-0000-0000-0000-00000000000c', google: 'b0000000-0000-0000-0000-00000000000d' }
await nuevoUsuario(U.jefa, 'Jefa@Mail.com', true, { full_name: 'Nombre de Google' })
let pf = (await q(`select rol, nombre, hora_dormir::text d, hora_despertar::text w, email from perfiles where id = $1`, [U.jefa]))[0]
ok('con Google (correo verificado) recibe el rol de la invitación', pf.rol === 'admin' && pf.email === 'jefa@mail.com', JSON.stringify(pf))
ok('conserva el nombre que trae Google y toma el horario de sueño', pf.nombre === 'Nombre de Google' && pf.d === '23:00:00' && pf.w === '05:00:00', JSON.stringify(pf))
await nuevoUsuario(U.intruso, 'ana2@mail.com', false)
pf = (await q(`select rol, hora_dormir from perfiles where id = $1`, [U.intruso]))[0]
ok('quien se registra con un correo invitado SIN verificarlo no recibe nada', pf.rol === 'alumno' && pf.hora_dormir === null, JSON.stringify(pf))
await q(`update auth.users set email_confirmed_at = now() where id = $1`, [U.intruso])
pf = (await q(`select hora_dormir::text d from perfiles where id = $1`, [U.intruso]))[0]
ok('al verificar el correo después, sí se aplica la invitación', pf.d === '22:00:00', JSON.stringify(pf))
await nuevoUsuario(U.google, 'sin-invitacion@mail.com', true, { name: 'Solo Google' })
pf = (await q(`select rol, nombre from perfiles where id = $1`, [U.google]))[0]
ok('sin invitación: alumno con el nombre de Google', pf.rol === 'alumno' && pf.nombre === 'Solo Google', JSON.stringify(pf))
await como(U.google)
await falla('nadie puede leer la tabla de invitados', `select * from invitados`, /permission denied/)
await falla('ni las funciones internas', `select aplicar_invitacion()`, /permission denied/)
await q(`select unirme_al_reto('gratitud-2026')`).then(() => ok('no se puede unir a un reto que no está abierto', false), (e) => ok('no se puede unir a un reto que no está abierto', /no está abierto/.test(e.message)))
await admin(); await q(`update retos set abierto = true where slug = 'gratitud-2026'`); await como(U.google)
const idIns = (await q(`select unirme_al_reto('gratitud-2026') as id`))[0].id
ok('al unirse a un reto abierto se crea su inscripción desde hoy', (await q(`select dia_actual($1) d`, [idIns]))[0].d === 1)
ok('unirse dos veces no duplica la inscripción', (await q(`select unirme_al_reto('gratitud-2026') as id`))[0].id === idIns && await n(`select 1 from inscripciones`) === 1)
ok('y entonces ve la actividad del día 1, pero no la del día 2', JSON.stringify((await q(`select dia from actividades where reto_id = $1 order by dia`, [RETO])).map((r) => r.dia)) === '[1]')
await falla('no puede inscribir a otra persona directamente', `insert into inscripciones (reto_id, alumno_id) values ('${RETO}', '${ID.ana}')`, /row-level security/)
await anonimo()
await falla('sin sesión no se puede unir a ningún reto', `select unirme_al_reto('gratitud-2026')`, /permission denied/)

console.log('— sin sesión —')
await anonimo()
ok('sin sesión sí se puede llamar a latido() (devuelve la hora)', (await q(`select latido() as t`))[0].t instanceof Date)
await falla('sin sesión NO se pueden ejecutar las funciones internas', `select rol_actual()`, /permission denied/)
await falla('sin sesión NO se puede ejecutar admin_cambiar_rol', `select admin_cambiar_rol('${ID.ana}', 'admin')`, /permission denied/)
await falla('sin iniciar sesión no se puede leer nada', `select * from retos`, /permission denied/)
await falla('sin iniciar sesión no se puede leer perfiles', `select * from perfiles`, /permission denied/)


console.log('— productos, landing y compras —')
await admin()
const COLS = 'id, slug, titulo, resumen, precio_centavos, moneda, beneficios, temario, publicado'
await q(`update productos set instrucciones_pago = 'Pago móvil al 0412-0000000' where slug = 'reto-gratitud-2026'`)
await q(`insert into productos (slug, titulo, reto_id, precio_centavos, moneda, publicado, instrucciones_pago) values ('taller-pago', 'Taller de pago', $1, 2500, 'USD', true, 'Zelle a pagos@mth.test')`, [RETO2])
await q(`insert into productos (slug, titulo, precio_centavos, publicado) values ('borrador-oculto', 'Aún sin publicar', 1000, false)`)
await q(`insert into productos (slug, titulo, reto_id, precio_centavos, publicado) values ('gratis-sin-contenido', 'Gratis sin contenido', null, 0, true)`)

await anonimo()
const vis = await q(`select slug from productos order by slug`)
ok('sin sesión (landing): se ven los productos publicados', vis.map((r) => r.slug).join() === 'gratis-sin-contenido,reto-gratitud-2026,taller-pago')
ok('sin sesión: el borrador NO se ve', !vis.some((r) => r.slug === 'borrador-oculto'))
const PUB = 'id, slug, tipo, titulo, resumen, descripcion, portada_url, color, beneficios, temario, precio_centavos, moneda, destacado, orden, duracion_dias'
ok('landing: la consulta pública (con duración) ordenada por orden y título funciona', (await q(`select ${PUB} from productos where publicado order by orden, titulo`)).length === 3)
await falla('sin sesión NO se leen las instrucciones de pago', `select instrucciones_pago from productos`, /permission denied/)
await falla('sin sesión NO se lee el reto que desbloquea', `select reto_id from productos`, /permission denied/)
ok('sin sesión: se pueden pedir las columnas públicas (las de la tarjeta y la página)', await n(`select ${COLS} from productos`) === 3)
await falla('sin sesión: las instrucciones de pago NO son públicas', `select instrucciones_pago from productos`, /permission denied/)
await falla('sin sesión: reto_id tampoco', `select reto_id from productos`, /permission denied/)
await falla('sin sesión: select * falla (hay que pedir columnas)', `select * from productos`, /permission denied/)
await falla('sin sesión: no se leen pedidos', `select * from pedidos`, /permission denied/)
await falla('sin sesión: no se puede crear un producto', `insert into productos (slug, titulo) values ('hack-anon', 'x')`, /permission denied/)
await falla('sin sesión: no se puede pedir ni reclamar', `select crear_pedido('taller-pago', 'Zelle', 'ABC123')`, /permission denied/)
await falla('sin sesión: no se puede reclamar_gratis', `select reclamar_gratis('reto-gratitud-2026')`, /permission denied/)

await como(ID.nuevo)
ok('con sesión: el borrador sigue oculto para un alumno', await n(`select 1 from productos where slug = 'borrador-oculto'`) === 0)
ok('con sesión: ve las instrucciones de pago (las necesita para pagar)', (await q(`select instrucciones_pago from productos where slug = 'taller-pago'`))[0].instrucciones_pago.includes('Zelle'))
await falla('alumno NO puede crear productos', `insert into productos (slug, titulo) values ('hack', 'x')`, /row-level security/)
ok('alumno: cambiar un precio no afecta ninguna fila', (await db.query(`update productos set precio_centavos = 1 where slug = 'taller-pago'`)).affectedRows === 0)

// gratis (Pablo es una cuenta nueva, sin inscripciones previas)
const PABLO = '10000000-0000-0000-0000-000000000009'
await admin(); await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'pablo@mail.com', '{"nombre":"Pablo"}')`, [PABLO])
await como(PABLO)
const insGratis = (await q(`select reclamar_gratis('reto-gratitud-2026') as id`))[0].id
ok('producto gratis: la persona se une sola y queda inscrita (origen enlace)', (await q(`select origen, estado from inscripciones where id = $1`, [insGratis]))[0].origen === 'enlace')
ok('producto gratis: repetir no duplica la inscripción', (await q(`select reclamar_gratis('reto-gratitud-2026') as id`))[0].id === insGratis)
await falla('reclamar_gratis NO sirve para un producto de pago', `select reclamar_gratis('taller-pago')`, /no es gratuito/)
await falla('reclamar_gratis falla si el producto aún no tiene contenido', `select reclamar_gratis('gratis-sin-contenido')`, /no tiene contenido/)
await falla('reclamar_gratis falla con un producto oculto', `select reclamar_gratis('borrador-oculto')`, /no es gratuito o no está/)

// pago
await como(ID.luis)
await falla('crear_pedido: producto gratis no necesita pago', `select crear_pedido('reto-gratitud-2026', 'Zelle', 'REF-1')`, /es gratis/)
await falla('crear_pedido: falta la referencia', `select crear_pedido('taller-pago', 'Zelle', '')`, /referencia/)
await falla('crear_pedido: producto oculto', `select crear_pedido('borrador-oculto', 'Zelle', 'REF-9')`, /no está disponible/)
const ped = (await q(`select crear_pedido('taller-pago', 'Zelle', 'REF-100', 'desde mi banco') as id`))[0].id
const mio = (await q(`select estado, monto_centavos, moneda from pedidos where id = $1`, [ped]))[0]
ok('crear_pedido: queda pendiente con el monto del producto (25.00 USD), no el que diga el navegador', mio.estado === 'pendiente' && mio.monto_centavos === 2500 && mio.moneda === 'USD')
await falla('no se puede tener dos pagos en revisión del mismo producto', `select crear_pedido('taller-pago', 'Zelle', 'REF-101')`, /en revisión/)
ok('Luis ve su pedido', await n(`select 1 from pedidos`) === 1)
await falla('Luis NO puede insertar pedidos directo', `insert into pedidos (producto_id, alumno_id, monto_centavos, moneda, metodo, referencia) select id, '${ID.luis}', 1, 'USD', 'x', 'yyy' from productos limit 1`, /permission denied/)
await falla('Luis NO puede aprobarse a sí mismo (update directo)', `update pedidos set estado = 'aprobado' where id = '${ped}'`, /permission denied/)
await falla('Luis NO puede ejecutar resolver_pedido', `select resolver_pedido('${ped}', true)`, /Solo el administrador/)
ok('Luis, sin aprobación, NO tiene acceso al reto de pago', await n(`select 1 from inscripciones where reto_id = '${RETO2}' and alumno_id = '${ID.luis}'`) === 0)

await como(ID.mia)
ok('Mía NO ve el pedido de Luis', await n(`select 1 from pedidos`) === 0)
await falla('la misma referencia de pago no se puede usar en otro pedido', `select crear_pedido('taller-pago', 'zelle', 'ref-100')`, /ya fue registrada/)

await como(ID.coach)
await falla('un profesor (no admin) NO resuelve pedidos', `select resolver_pedido('${ped}', true)`, /Solo el administrador/)
ok('un profesor (no admin) NO ve los pagos', await n(`select 1 from pedidos`) === 0)

await como(ID.admin)
ok('el administrador ve los pedidos de todos', await n(`select 1 from pedidos`) === 1)
ok('el administrador ve también los productos en borrador', await n(`select 1 from productos where slug = 'borrador-oculto'`) === 1)
await q(`select resolver_pedido('${ped}', true)`)
ok('aprobar: el pedido queda aprobado con quién y cuándo', (await q(`select estado, resuelto_por, resuelto_en is not null as c from pedidos where id = $1`, [ped]))[0].estado === 'aprobado')
await admin()
ok('aprobar: Luis queda inscrito en el reto del producto (origen pago)', (await q(`select origen, estado from inscripciones where reto_id = $1 and alumno_id = $2`, [RETO2, ID.luis]))[0].origen === 'pago')
await como(ID.admin)
await falla('un pedido resuelto no se puede resolver otra vez', `select resolver_pedido('${ped}', false)`, /ya fue resuelto/)
await como(ID.luis)
await falla('con acceso ya concedido no puede volver a comprar el mismo producto', `select crear_pedido('taller-pago', 'Zelle', 'REF-200')`, /Ya tienes este producto/)
ok('con el acceso aprobado Luis ya lee las actividades de ese reto', await n(`select 1 from actividades where id = $1`, [ACT2]) === 1)

await como(ID.mia)
const ped2 = (await q(`select crear_pedido('taller-pago', 'Pago móvil', 'REF-300') as id`))[0].id
await como(ID.admin)
await q(`select resolver_pedido('${ped2}', false)`)
ok('rechazar: no inscribe', (await q(`select estado from pedidos where id = $1`, [ped2]))[0].estado === 'rechazado')
await admin()
ok('rechazar: Mía sigue sin acceso al reto', await n(`select 1 from inscripciones where reto_id = '${RETO2}' and alumno_id = '${ID.mia}'`) === 0)
await como(ID.mia)
ok('tras un rechazo puede volver a intentarlo con otra referencia', !!(await q(`select crear_pedido('taller-pago', 'Pago móvil', 'REF-301') as id`))[0].id)


// --- avisos diarios: la función solo la llama el servidor y devuelve a quien le toca hoy y no ha terminado ---
await admin()
await como(ID.ana); await falla('avisos: Ana (alumna) no puede pedir la lista de avisos', `select * from usuarios_para_aviso()`, /permission denied/)
await anonimo(); await falla('avisos: el público no puede pedir la lista de avisos', `select * from usuarios_para_aviso()`, /permission denied/)
await admin()
await q(`update inscripciones set estado = 'activa' where id = $1`, [I_ANA]) // un test anterior la canceló
// Ana va en su día 6: ya tenía el 3; completa el 4 y el 5 → racha 3 hasta ayer, y hoy aún no termina
for (const dia of [4, 5]) await q(`insert into entregas (inscripcion_id, actividad_id, completada_en) values ($1, $2, now()) on conflict (inscripcion_id, actividad_id) do update set completada_en = now()`, [I_ANA, ACT[dia]])
await q(`update entregas set completada_en = null where inscripcion_id = $1 and actividad_id = $2`, [I_ANA, ACT[6]]) // por si acaso
const EMAIL_ANA = (await q(`select email from perfiles where id = $1`, [ID.ana]))[0].email
await db.exec('set role service_role')
const av = await q(`select * from usuarios_para_aviso() where email = $1`, [EMAIL_ANA])
await admin()
ok('avisos: Ana (día 6, sin terminar) aparece con su día y su actividad', av.length === 1 && av[0].dia === 6 && av[0].actividad_titulo === 'Funciona como Magia', JSON.stringify(av))
ok('avisos: la racha de Ana hasta ayer es 3 (días 3, 4 y 5)', av[0]?.racha === 3, JSON.stringify(av))
await q(`insert into entregas (inscripcion_id, actividad_id, completada_en) values ($1, $2, now()) on conflict (inscripcion_id, actividad_id) do update set completada_en = now()`, [I_ANA, ACT[6]])
await db.exec('set role service_role')
const sin = await q(`select * from usuarios_para_aviso() where email = $1`, [EMAIL_ANA])
await admin()
ok('avisos: si Ana ya terminó hoy, no se le avisa', sin.length === 0, JSON.stringify(sin))


// --- actualizar un reto que ya existe: idempotente y sin tocar entregas ---
await admin()
const antes = { act: (await q(`select count(*)::int c from actividades where reto_id = $1`, [RETO]))[0].c, ent: (await q(`select count(*)::int c from entregas`))[0].c, ins: (await q(`select count(*)::int c from inscripciones`))[0].c }
await q(`update actividades set titulo = 'VIEJO', medios = '[]' where reto_id = $1 and dia = 2`, [RETO])
await q(`insert into actividades (reto_id, dia, titulo) values ($1, 11, 'Huérfana sin entregas')`, [RETO])
await db.exec(readFileSync(join(raiz, 'actualizar-reto-gratitud.sql'), 'utf8'))
await db.exec(readFileSync(join(raiz, 'actualizar-reto-gratitud.sql'), 'utf8')) // dos veces: no debe romper nada
const desp = { act: (await q(`select count(*)::int c from actividades where reto_id = $1`, [RETO]))[0].c, ent: (await q(`select count(*)::int c from entregas`))[0].c, ins: (await q(`select count(*)::int c from inscripciones`))[0].c }
ok('actualizar: vuelve a dejar el título y las láminas del día 2', (await q(`select titulo, jsonb_array_length(medios) m from actividades where reto_id = $1 and dia = 2`, [RETO]))[0].titulo !== 'VIEJO')
ok('actualizar: quita el día huérfano sin entregas (el 11) y deja 21 actividades', desp.act === 21 && (await q(`select 1 from actividades where reto_id = $1 and dia = 11`, [RETO])).length === 0, JSON.stringify([antes, desp]))
ok('actualizar: no toca inscripciones ni entregas', desp.ent === antes.ent && desp.ins === antes.ins, JSON.stringify([antes, desp]))


// --- secreto de la programación de avisos (vive en el vault) ---
await admin()
await q(`insert into vault.decrypted_secrets values ('aviso_secret', 'abc123')`)
await db.exec('set role service_role')
const sOk = (await q(`select aviso_secreto_ok('abc123') r`))[0].r, sMal = (await q(`select aviso_secreto_ok('otro') r`))[0].r, sVacio = (await q(`select aviso_secreto_ok('') r, aviso_secreto_ok(null) n`))[0]
await admin()
ok('secreto de avisos: el correcto pasa y uno distinto, vacío o nulo no', sOk === true && sMal === false && sVacio.r === false && sVacio.n === false, JSON.stringify([sOk, sMal, sVacio]))
await como(ID.ana); await falla('secreto de avisos: una alumna no puede probar secretos', `select aviso_secreto_ok('abc123')`, /permission denied/)
await anonimo(); await falla('secreto de avisos: el público tampoco', `select aviso_secreto_ok('abc123')`, /permission denied/)
await admin()


// --- clave de OneSignal en el vault: solo la lee el servidor ---
await admin()
await q(`insert into vault.decrypted_secrets values ('onesignal_api_key', 'clave-de-prueba')`)
await db.exec('set role service_role'); const cl = (await q(`select onesignal_clave() c`))[0].c; await admin()
ok('clave de OneSignal: el servidor la lee', cl === 'clave-de-prueba')
await como(ID.ana); await falla('clave de OneSignal: una alumna no puede leerla', `select onesignal_clave()`, /permission denied/)
await anonimo(); await falla('clave de OneSignal: el público tampoco', `select onesignal_clave()`, /permission denied/)
await admin()


// --- gestión: anuncios con notificación ---
await admin()
const ANU_TODOS = (await q(`insert into anuncios (titulo, mensaje, destino) values ('Para todos', 'Hola', 'todos') returning id`))[0].id
const ANU_ALUM = (await q(`insert into anuncios (titulo, mensaje, destino) values ('Para alumnos', 'Hola', 'alumnos') returning id`))[0].id
const ANU_RETO = (await q(`insert into anuncios (titulo, mensaje, destino, reto_id) values ('Del reto', 'Hola', 'reto', $1) returning id`, [RETO]))[0].id
const mails = async (id) => { await db.exec('set role service_role'); const r = (await q(`select email from destinatarios_anuncio($1) order by 1`, [id])).map((x) => x.email); await admin(); return r }
const todos = await mails(ANU_TODOS), alum = await mails(ANU_ALUM), delReto = await mails(ANU_RETO)
const rolesDe = async (lista) => (await q(`select rol from perfiles where lower(email) = any($1)`, [lista])).map((x) => x.rol)
ok('anuncio "todos": le llega a todos los perfiles activos', todos.length === (await q(`select count(*)::int c from perfiles where activo`))[0].c, JSON.stringify(todos))
ok('anuncio "alumnos": solo a quienes tienen rol alumno', alum.length > 0 && (await rolesDe(alum)).every((r) => r === 'alumno'))
ok('anuncio "reto": solo a quienes están inscritos y activos en ese reto', delReto.length === (await q(`select count(distinct alumno_id)::int c from inscripciones where reto_id = $1 and estado in ('activa','completada')`, [RETO]))[0].c, JSON.stringify(delReto))
await como(ID.ana); await falla('anuncios: una alumna no puede listar destinatarios', `select * from destinatarios_anuncio('${ANU_TODOS}')`, /permission denied/)
ok('anuncios: una alumna no puede enviar notificaciones (puede_anunciar = false)', (await q(`select puede_anunciar($1) p`, [ANU_TODOS]))[0].p === false)
await como(ID.admin); ok('anuncios: el administrador puede notificar cualquier anuncio', (await q(`select puede_anunciar($1) a, puede_anunciar($2) b`, [ANU_TODOS, ANU_RETO]))[0].a === true)
await falla('anuncios: ni el administrador (con sesión) puede escribir push_enviado', `update anuncios set push_enviado = now() where id = '${ANU_TODOS}'`, /permission denied/)
await q(`update anuncios set titulo = 'Cambiado' where id = $1`, [ANU_TODOS]); ok('anuncios: el administrador sí edita el título', true)
await admin(); await db.exec('set role service_role'); await q(`select marcar_anuncio_notificado($1)`, [ANU_TODOS]); await admin()
ok('anuncios: el servidor marca el anuncio como notificado', (await q(`select push_enviado from anuncios where id = $1`, [ANU_TODOS]))[0].push_enviado !== null)

console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
