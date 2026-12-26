// Prueba del backend con una hoja simulada (sin tocar Google). Desde la raíz del repo: node apps-script/prueba-backend.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto')
const sheets = {}
const mkSheet = (name) => { const rows = []; return { name, rows,
  getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
  appendRow: (r) => rows.push(r), setFrozenRows(){}, deleteRow: (i) => rows.splice(i-1,1),
  getRange: (a,b,c,d) => { const self = { setNumberFormat(){return self}, setDataValidation(){return self},
      setValues: (v) => { v.forEach((row,i)=>row.forEach((x,j)=>{ rows[a-1+i]=rows[a-1+i]||[]; rows[a-1+i][b-1+j]=x })); return self },
      setValue: (x)=>{ rows[a-1]=rows[a-1]||[]; rows[a-1][b-1]=x } }; return self } } }
const props = {}
let NOW = new Date('2026-12-26T10:10:00Z')
class FakeDate extends Date { constructor(...a){ if (a.length) super(...a); else super(NOW.getTime()) } static now(){ return NOW.getTime() } }
const fetches = []; let fetchResp = { code: 200, body: { id: 'abc' } }
const triggers = []
const ctx = { console, Date: FakeDate,
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n], insertSheet: (n) => (sheets[n] = mkSheet(n)) }), newDataValidation: () => ({ requireValueInList(){return this}, setAllowInvalid(){return this}, build(){return {}} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k,v)=>{props[k]=v}, deleteProperty: (k)=>{delete props[k]} }) },
  LockService: { getScriptLock: () => ({ waitLock(){}, releaseLock(){} }) },
  ContentService: { createTextOutput: (t) => ({ setMimeType: () => t }), MimeType: { JSON: 'json' } },
  UrlFetchApp: { fetch: (url, o) => { fetches.push({ url, o, body: JSON.parse(o.payload) }); return { getResponseCode: () => fetchResp.code, getContentText: () => JSON.stringify(fetchResp.body) } } },
  ScriptApp: { getProjectTriggers: () => triggers.slice(), deleteTrigger: (t) => triggers.splice(triggers.indexOf(t),1), newTrigger: (fn) => ({ timeBased(){return this}, everyMinutes(){return this}, create(){ triggers.push({ getHandlerFunction: () => fn }) } }) },
  Session: { getScriptTimeZone: () => 'UTC' }, Logger: { log(){} },
  Utilities: { getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' },
    computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s).digest()).map(b => b > 127 ? b - 256 : b),
    computeHmacSha256Signature: (p, k) => Array.from(crypto.createHmac('sha256', k).update(p).digest()).map(b => b > 127 ? b - 256 : b),
    base64EncodeWebSafe: (s) => Buffer.from(s).toString('base64url'), base64DecodeWebSafe: (s) => Buffer.from(s, 'base64url'),
    newBlob: (b) => ({ getDataAsString: () => Buffer.from(b).toString() }),
    formatDate: (d, tz, f) => { const p = (n) => String(n).padStart(2,'0'); const m = { yyyy: d.getUTCFullYear(), MM: p(d.getUTCMonth()+1), dd: p(d.getUTCDate()), HH: p(d.getUTCHours()), H: d.getUTCHours(), mm: p(d.getUTCMinutes()), m: d.getUTCMinutes() }; return f.replace(/yyyy|MM|dd|HH|H|mm|m/g, (x) => m[x]) } } }
vm.createContext(ctx)
vm.runInContext(fs.readFileSync('apps-script/Code.gs','utf8') + '\n' + fs.readFileSync('apps-script/Centro.gs','utf8'), ctx)
const run = (n, ...a) => vm.runInContext(n, ctx)(...a)
const call = (o) => JSON.parse(run('doPost', { postData: { contents: JSON.stringify(o) } }))
let ok = true; const t = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) ok = false }

props.CODIGO_ACCESO = 'CURSO'; run('setup')
t('setup crea Ejercicios con la contabilidad publicada', sheets.Ejercicios.rows.length === 2 && sheets.Ejercicios.rows[1][0] === 'contabilidad' && sheets.Ejercicios.rows[1][3] === 'publicado')
t('setup crea Anuncios', !!sheets.Anuncios)
const reg = (n, e) => call({ action:'registro', nombre:n, email:e, password:'123456', codigo:'CURSO' })
const prof = reg('Profe','profe@mail.com'), ana = reg('Ana','ana@mail.com'), luis = reg('Luis','luis@mail.com'), jo = reg('Johanna','johanna@mail.com')
const rolDe = (e) => sheets.Usuarios.rows.find(x=>x[0]===e)
rolDe('profe@mail.com')[7] = 'administrador'; rolDe('johanna@mail.com')[7] = 'profesor'
const adm = call({ action:'login', email:'profe@mail.com', password:'123456' })

// --- centro
let h = call({ action:'hub', token: ana.token })
t('hub: alumno ve la contabilidad publicada con su progreso', h.success && h.ejercicios.length === 1 && h.ejercicios[0].progreso.diasCompletos === 0)
t('hub: un token inválido se rechaza', call({ action:'hub', token:'x' }).success === false)

// --- anuncios (sin OneSignal)
t('alumno NO puede crear anuncios', call({ action:'admin_anuncio', token: ana.token, titulo:'x', mensaje:'y', destino:'todos', push:true }).message === 'Sin permiso')
let r = call({ action:'admin_anuncio', token: adm.token, titulo:'Bienvenidos', mensaje:'Empezamos el lunes', destino:'todos', push:true })
t('anuncio sin OneSignal: se guarda y avisa por qué no hubo push', r.success && r.push.enviado === false && /no está configurado/.test(r.push.motivo) && sheets.Anuncios.rows.length === 2)
t('anuncio exige título y mensaje', call({ action:'admin_anuncio', token: adm.token, titulo:'', mensaje:'y', destino:'todos' }).success === false)
t('destino inválido se rechaza', call({ action:'admin_anuncio', token: adm.token, titulo:'a', mensaje:'b', destino:'nadie' }).success === false)

// --- anuncios con OneSignal
props.ONESIGNAL_APP_ID = 'app-1'; props.ONESIGNAL_API_KEY = 'secreta'; props.SITIO_URL = 'https://centro.onrender.com/'
r = call({ action:'admin_anuncio', token: adm.token, titulo:'Solo alumnos', mensaje:'Entrega el viernes', destino:'alumnos', enlace:'/e/contabilidad', push:true })
let f = fetches.at(-1)
t('push a alumnos usa external_id solo de alumnos', r.push.enviado === true && f.url.startsWith('https://api.onesignal.com/notifications') && f.o.headers.Authorization === 'Key secreta' && JSON.stringify(f.body.include_aliases.external_id.sort()) === JSON.stringify(['ana@mail.com','luis@mail.com']))
t('push abre el enlace dentro del sitio', f.body.url === 'https://centro.onrender.com/e/contabilidad' && f.body.app_id === 'app-1' && f.body.contents.es === 'Entrega el viernes')
r = call({ action:'admin_anuncio', token: adm.token, titulo:'Para todos', mensaje:'Hola', destino:'todos', push:true })
t('push a todos usa el segmento de suscritos', fetches.at(-1).body.included_segments[0] === 'Subscribed Users' && !fetches.at(-1).body.include_aliases)
fetchResp = { code: 200, body: { id: '', errors: ['All included players are not subscribed'] } }
r = call({ action:'admin_anuncio', token: adm.token, titulo:'Nadie suscrito', mensaje:'Hola', destino:'todos', push:true })
t('si nadie está suscrito se informa sin fallar', r.success && r.push.enviado === false && /subscribed/.test(r.push.motivo))
fetchResp = { code: 200, body: { id: 'abc' } }
r = call({ action:'admin_anuncio', token: adm.token, titulo:'Enlace malo', mensaje:'x', destino:'todos', enlace:'javascript:alert(1)', push:false })
t('enlaces peligrosos se descartan', r.success && sheets.Anuncios.rows.at(-1)[6] === '')

// --- el feed respeta el destino
h = call({ action:'hub', token: ana.token }); const hp = call({ action:'hub', token: jo.token })
t('alumno ve el anuncio "solo alumnos"', h.anuncios.some(a=>a.titulo==='Solo alumnos'))
t('profesor NO ve los anuncios dirigidos a alumnos', !hp.anuncios.some(a=>a.titulo==='Solo alumnos') && hp.anuncios.some(a=>a.titulo==='Para todos'))
t('el más reciente va primero', h.anuncios[0].titulo === 'Enlace malo')

// --- ejercicios
const n0 = fetches.length
r = call({ action:'admin_ejercicio', token: adm.token, id:'Mi Ejercicio', titulo:'x' })
t('id inválido se rechaza', r.success === false)
r = call({ action:'admin_ejercicio', token: adm.token, id:'metas', titulo:'Mis metas', descripcion:'Define tus metas', estado:'borrador', orden:2 })
t('ejercicio en borrador no avisa ni se ve en el centro', r.success && fetches.length === n0 && !call({ action:'hub', token: ana.token }).ejercicios.some(e=>e.id==='metas'))
r = call({ action:'admin_ejercicio', token: adm.token, id:'metas', titulo:'Mis metas', descripcion:'Define tus metas', estado:'publicado', orden:2, avisar:true })
t('al publicar con aviso: push a alumnos + anuncio en el feed', r.success && r.push.enviado && fetches.length === n0 + 1 && fetches.at(-1).body.headings.es === 'Nuevo ejercicio: Mis metas' && fetches.at(-1).body.url === 'https://centro.onrender.com/e/metas')
t('ya aparece publicado y ordenado', JSON.stringify(call({ action:'hub', token: ana.token }).ejercicios.map(e=>e.id)) === JSON.stringify(['contabilidad','metas']))
const n1 = fetches.length
call({ action:'admin_ejercicio', token: adm.token, id:'metas', titulo:'Mis metas 2', descripcion:'', estado:'publicado', orden:2, avisar:true })
t('editar uno ya publicado NO vuelve a avisar', fetches.length === n1)
t('enlace externo debe ser https', call({ action:'admin_ejercicio', token: adm.token, id:'ext', titulo:'Ext', estado:'publicado', url:'http://x.com' }).success === false)
t('alumno NO administra ejercicios', call({ action:'admin_ejercicio', token: ana.token, id:'zz', titulo:'Z' }).message === 'Sin permiso')
t('el admin ve también los borradores', call({ action:'admin_ejercicios', token: adm.token }).ejercicios.length === 2)

// --- recordatorios (10:10 UTC; ventana 09:40–10:10)
const perfilDe = (e, d, w) => { const u = rolDe(e); u[5] = d; u[6] = w }
perfilDe('ana@mail.com','22:00','06:00'); perfilDe('luis@mail.com','22:00','06:00'); perfilDe('johanna@mail.com','22:00','10:00'); perfilDe('profe@mail.com','10:00','06:00')
sheets.Registros.rows.push(['luis@mail.com','2026-12-26','09:30','Estudio','inversion','x']) // Luis ya registró el bloque 9:30
props.TIMEZONE = 'UTC'; props.REC_ULTIMA = String(NOW.getTime() - 30*60000)
const n2 = fetches.length
run('recordatoriosContabilidad')
const nuevos = fetches.slice(n2)
const bloque = nuevos.find(x => /Qué hiciste/.test(x.body.contents.es))
t('recordatorio del bloque: pregunta por 9:30–10:00 solo a quien no lo registró', bloque && bloque.body.contents.es === '¿Qué hiciste de 9:30 a.m. – 10:00 a.m.?' && bloque.body.include_aliases.external_id.includes('ana@mail.com') && !bloque.body.include_aliases.external_id.includes('luis@mail.com'))
t('el recordatorio abre directo el registro', bloque.body.url === 'https://centro.onrender.com/e/contabilidad?registrar=1')
const bd = nuevos.find(x => x.body.headings.es === 'Buenos días'), ac = nuevos.find(x => x.body.headings.es === 'Es hora de acostarte')
t('"Buenos días" a quien despierta a las 10:00', bd && JSON.stringify(bd.body.include_aliases.external_id) === JSON.stringify(['johanna@mail.com']) && /sueno=1/.test(bd.body.url))
t('"Es hora de acostarte" a quien se acuesta a las 10:00', ac && JSON.stringify(ac.body.include_aliases.external_id) === JSON.stringify(['profe@mail.com']))
const n3 = fetches.length; NOW = new Date('2026-12-26T10:12:00Z'); run('recordatoriosContabilidad')
t('una segunda ejecución 2 min después no repite avisos', fetches.length === n3)
NOW = new Date('2026-12-26T23:10:00Z'); props.REC_ULTIMA = String(NOW.getTime() - 30*60000); const n4 = fetches.length; run('recordatoriosContabilidad')
t('de noche (fuera del horario despierto) no pregunta por bloques', !fetches.slice(n4).some(x => /Qué hiciste/.test(x.body.contents.es)))
run('instalarRecordatorios'); run('instalarRecordatorios')
t('instalarRecordatorios deja un solo disparador', triggers.length === 1 && triggers[0].getHandlerFunction() === 'recordatoriosContabilidad')
process.exit(ok ? 0 : 1)
