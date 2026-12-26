/**
 * CENTRO MTH — Ejercicios, anuncios y notificaciones (OneSignal).
 * Se pega como un segundo archivo del mismo proyecto de Apps Script (junto a Code.gs).
 *
 * Hojas (las crea setup() de Code.gs):
 *   Ejercicios: Id | Titulo | Descripcion | Estado (publicado|borrador) | Orden | Url (opcional) | Publicado
 *               Url vacía = ejercicio integrado en la app (debe existir su pantalla). Con Url = enlace externo.
 *   Anuncios:   Id | Fecha | Titulo | Mensaje | Autor | Destino (todos|alumnos) | Enlace | Push
 *
 * Propiedades del proyecto (Configuración del proyecto > Propiedades de la secuencia de comandos):
 *   ONESIGNAL_APP_ID   ID de la app de OneSignal (no es secreto).
 *   ONESIGNAL_API_KEY  "REST API Key" de OneSignal (SECRETA: solo aquí, nunca en el sitio ni en GitHub).
 *   SITIO_URL          Dirección del sitio, p. ej. https://centro-mth.onrender.com (para abrir el aviso en el lugar correcto).
 *   TIMEZONE           (opcional) Zona horaria del curso para los recordatorios; por defecto la del proyecto.
 */

var HOJA_EJERCICIOS = 'Ejercicios';
var HOJA_ANUNCIOS = 'Anuncios';
var ESTADOS_EJERCICIO = ['publicado', 'borrador'];
var DESTINOS = ['todos', 'alumnos'];

/* ---------- Hojas ---------- */

function hojaEjercicios_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ws = ss.getSheetByName(HOJA_EJERCICIOS);
  if (!ws) {
    ws = ss.insertSheet(HOJA_EJERCICIOS);
    ws.getRange(1, 1, 1, 7).setValues([['Id', 'Titulo', 'Descripcion', 'Estado', 'Orden', 'Url', 'Publicado']]);
    ws.getRange('A:G').setNumberFormat('@');
    ws.setFrozenRows(1);
    ws.appendRow(['contabilidad', 'La contabilidad de tu tiempo',
      'Registra tu día en bloques de 30 minutos y revisa tu estado de resultados semanal.', 'publicado', '1', '', new Date().toISOString()]);
  }
  return ws;
}

function hojaAnuncios_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ws = ss.getSheetByName(HOJA_ANUNCIOS);
  if (!ws) {
    ws = ss.insertSheet(HOJA_ANUNCIOS);
    ws.getRange(1, 1, 1, 8).setValues([['Id', 'Fecha', 'Titulo', 'Mensaje', 'Autor', 'Destino', 'Enlace', 'Push']]);
    ws.getRange('A:H').setNumberFormat('@');
    ws.setFrozenRows(1);
  }
  return ws;
}

function ejercicios_(soloPublicados) {
  var filas = hojaEjercicios_().getDataRange().getValues(), out = [];
  for (var i = 1; i < filas.length; i++) {
    var r = filas[i];
    if (!r[0]) continue;
    var estado = String(r[3]).trim().toLowerCase() === 'publicado' ? 'publicado' : 'borrador';
    if (soloPublicados && estado !== 'publicado') continue;
    out.push({ id: String(r[0]), titulo: String(r[1]), descripcion: String(r[2]), estado: estado, orden: Number(r[4]) || 999, url: String(r[5] || ''), publicado: String(r[6] || '') });
  }
  out.sort(function (a, b) { return a.orden - b.orden; });
  return out;
}

/* ---------- Centro (lo que ve cada persona al entrar) ---------- */

function hub_(d) {
  var email = verificarToken_(d.token);
  var rol = roles_()[email] || 'alumno';
  var lista = ejercicios_(true);
  var progreso = progresoContabilidad_(email);
  lista.forEach(function (e) { if (e.id === 'contabilidad') e.progreso = progreso; });

  var filas = hojaAnuncios_().getDataRange().getValues(), anuncios = [];
  for (var i = filas.length - 1; i >= 1 && anuncios.length < 15; i--) {
    var r = filas[i];
    if (!r[0]) continue;
    if (String(r[5]) === 'alumnos' && rol !== 'alumno') continue;
    anuncios.push({ id: String(r[0]), fecha: String(r[1]), titulo: String(r[2]), mensaje: String(r[3]), enlace: String(r[6] || '') });
  }
  return { success: true, ejercicios: lista, anuncios: anuncios, admin: rol === 'administrador', rol: rol, token: crearToken_(email) };
}

/** Días completos y con actividad de la persona en La contabilidad de tu tiempo (todo el curso). */
function progresoContabilidad_(email) {
  var filas = hoja_(HOJA_REGISTROS).getDataRange().getValues(), dias = {};
  for (var i = 1; i < filas.length; i++) {
    if (String(filas[i][0]).toLowerCase() !== email) continue;
    var f = fechaTexto_(filas[i][1]);
    dias[f] = (dias[f] || 0) + 1;
  }
  var llaves = Object.keys(dias), completos = 0;
  llaves.forEach(function (f) { if (dias[f] >= BLOQUES_DIA_COMPLETO) completos++; });
  return { diasCompletos: completos, diasConActividad: llaves.length };
}

/* ---------- Administración: anuncios y ejercicios ---------- */

function adminAnuncios_(d) {
  requerirAdmin_(d.token);
  var filas = hojaAnuncios_().getDataRange().getValues(), out = [];
  for (var i = filas.length - 1; i >= 1 && out.length < 60; i--) {
    var r = filas[i];
    if (!r[0]) continue;
    out.push({ id: String(r[0]), fecha: String(r[1]), titulo: String(r[2]), mensaje: String(r[3]), autor: String(r[4]), destino: String(r[5]), enlace: String(r[6] || ''), push: String(r[7] || '') });
  }
  return { success: true, anuncios: out, pushConfigurado: pushConfigurado_() };
}

function adminAnuncioCrear_(d) {
  var autor = requerirAdmin_(d.token);
  var titulo = String(d.titulo || '').trim().slice(0, 80);
  var mensaje = String(d.mensaje || '').trim().slice(0, 500);
  var destino = String(d.destino || 'todos');
  var enlace = rutaSegura_(d.enlace);
  if (!titulo || !mensaje) return fail_('Escribe un título y un mensaje');
  if (DESTINOS.indexOf(destino) === -1) return fail_('Destino no válido');

  var push = d.push ? enviarPush_({ titulo: titulo, mensaje: mensaje, ruta: enlace || '/', emails: destinoEmails_(destino) }) : { enviado: false, motivo: 'Solo publicado en el centro' };
  hojaAnuncios_().appendRow([Utilities.getUuid(), new Date().toISOString(), titulo, mensaje, autor, destino, enlace, push.enviado ? 'enviado' : 'no']);
  return { success: true, push: push };
}

function adminEjercicios_(d) {
  requerirAdmin_(d.token);
  return { success: true, ejercicios: ejercicios_(false), pushConfigurado: pushConfigurado_() };
}

/** Crea o edita un ejercicio. Si pasa a "publicado" y se pide avisar, se publica un anuncio y se envía la notificación. */
function adminEjercicioGuardar_(d) {
  var autor = requerirAdmin_(d.token);
  var id = String(d.id || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{2,30}$/.test(id)) return fail_('El identificador usa 2 a 30 letras minúsculas, números o guiones');
  var titulo = String(d.titulo || '').trim().slice(0, 80);
  var descripcion = String(d.descripcion || '').trim().slice(0, 300);
  var estado = String(d.estado || 'borrador');
  var orden = Math.max(1, Math.min(999, Number(d.orden) || 999));
  var url = String(d.url || '').trim();
  if (!titulo) return fail_('Escribe un título');
  if (ESTADOS_EJERCICIO.indexOf(estado) === -1) return fail_('Estado no válido');
  if (url && !/^https:\/\/[^\s]+$/.test(url)) return fail_('El enlace externo debe empezar con https://');

  var ws = hojaEjercicios_();
  var filas = ws.getDataRange().getValues(), fila = 0, antes = '';
  for (var i = 1; i < filas.length; i++) if (String(filas[i][0]) === id) { fila = i + 1; antes = String(filas[i][3]).trim().toLowerCase(); break; }
  var nuevoPublicado = estado === 'publicado' && antes !== 'publicado';
  var publicado = fila ? String(filas[fila - 1][6] || '') : '';
  if (nuevoPublicado || (estado === 'publicado' && !publicado)) publicado = new Date().toISOString();

  var datos = [id, titulo, descripcion, estado, String(orden), url, publicado];
  if (fila) ws.getRange(fila, 1, 1, 7).setValues([datos]); else ws.appendRow(datos);

  var push = null;
  if (nuevoPublicado && d.avisar) {
    var texto = descripcion || 'Ya puedes empezar.';
    var ruta = url ? '/' : '/e/' + id;
    push = enviarPush_({ titulo: 'Nuevo ejercicio: ' + titulo, mensaje: texto, ruta: ruta, emails: destinoEmails_('alumnos') });
    hojaAnuncios_().appendRow([Utilities.getUuid(), new Date().toISOString(), 'Nuevo ejercicio: ' + titulo, texto, autor, 'alumnos', ruta, push.enviado ? 'enviado' : 'no']);
  }
  return { success: true, push: push };
}

/** Solo rutas internas ("/e/contabilidad") o direcciones https; cualquier otra cosa se descarta. */
function rutaSegura_(v) {
  var t = String(v || '').trim();
  if (!t) return '';
  if (/^\/[A-Za-z0-9\/_\-?=&.]*$/.test(t) && t.indexOf('//') !== 0) return t.slice(0, 200);
  if (/^https:\/\/[^\s]+$/.test(t)) return t.slice(0, 300);
  return '';
}

function destinoEmails_(destino) {
  if (destino !== 'alumnos') return null; // null = todas las personas suscritas
  var r = roles_(), out = [];
  for (var e in r) if (r[e] === 'alumno') out.push(e);
  return out;
}

/* ---------- OneSignal ---------- */

function configPush_() {
  var p = PropertiesService.getScriptProperties();
  return { appId: p.getProperty('ONESIGNAL_APP_ID'), key: p.getProperty('ONESIGNAL_API_KEY'), sitio: String(p.getProperty('SITIO_URL') || '').replace(/\/$/, '') };
}
function pushConfigurado_() { var c = configPush_(); return !!(c.appId && c.key); }

/** o: { titulo, mensaje, ruta, emails }  emails = lista de correos (external_id) o null para todas las personas suscritas. */
function enviarPush_(o) {
  var c = configPush_();
  if (!c.appId || !c.key) return { enviado: false, motivo: 'OneSignal no está configurado (faltan ONESIGNAL_APP_ID y ONESIGNAL_API_KEY)' };
  var cuerpo = { app_id: c.appId, target_channel: 'push', headings: { en: o.titulo, es: o.titulo }, contents: { en: o.mensaje, es: o.mensaje } };
  var ruta = o.ruta || '/';
  if (/^https:\/\//.test(ruta)) cuerpo.url = ruta; else if (c.sitio) cuerpo.url = c.sitio + ruta;
  if (o.emails) {
    if (!o.emails.length) return { enviado: false, motivo: 'No hay destinatarios' };
    cuerpo.include_aliases = { external_id: o.emails };
  } else {
    cuerpo.included_segments = ['Subscribed Users'];
  }
  try {
    var r = UrlFetchApp.fetch('https://api.onesignal.com/notifications?c=push', {
      method: 'post', contentType: 'application/json', headers: { Authorization: 'Key ' + c.key }, payload: JSON.stringify(cuerpo), muteHttpExceptions: true
    });
    var code = r.getResponseCode(), j = {};
    try { j = JSON.parse(r.getContentText()); } catch (e) {}
    // OneSignal responde 200 sin "id" cuando nadie está suscrito aún.
    if (code >= 200 && code < 300 && j.id) return { enviado: true, id: j.id };
    return { enviado: false, motivo: j.errors ? JSON.stringify(j.errors).slice(0, 200) : 'OneSignal respondió ' + code };
  } catch (err) {
    return { enviado: false, motivo: 'No se pudo contactar a OneSignal' };
  }
}

/* ---------- Recordatorios automáticos (La contabilidad de tu tiempo) ---------- */

/** Ejecutar UNA vez desde el editor: crea el disparador que revisa cada 30 minutos. */
function instalarRecordatorios() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'recordatoriosContabilidad') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('recordatoriosContabilidad').timeBased().everyMinutes(30).create();
}

function hhmm_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
function hora12_(m) {
  var h = Math.floor(m / 60) % 24, h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + ':' + ('0' + (m % 60)).slice(-2) + ' ' + (h >= 12 ? 'p.m.' : 'a.m.');
}
/** ¿Está despierta la persona a esa hora (min del día) según su horario habitual? El fin es inclusivo (hora de dormir). */
function despiertoEn_(min, perfil) {
  var w = minDe_(perfil.despertar), b = minDe_(perfil.dormir);
  return w < b ? (min > w && min <= b) : (min > w || min <= b);
}
/** ¿Cae el instante `m` (min del día) en la ventana que termina en `fin` y dura `span` minutos? */
function enVentana_(m, fin, span) { var dif = (fin - m + 1440) % 1440; return dif >= 0 && dif < span; }

/**
 * Cada 30 min: (1) pregunta qué hizo en el bloque que acaba de terminar a quien no lo registró;
 * (2) "buenos días, ¿cuánto dormiste?" a la hora habitual de despertar; (3) aviso de hora de acostarse.
 * Usa la ventana desde la última ejecución para no repetir ni perder avisos aunque Google retrase el disparador.
 */
function recordatoriosContabilidad() {
  var props = PropertiesService.getScriptProperties();
  var tz = props.getProperty('TIMEZONE') || Session.getScriptTimeZone();
  var ahora = new Date();
  var ultima = Number(props.getProperty('REC_ULTIMA')) || (ahora.getTime() - 30 * 60000);
  var desde = Math.max(ultima, ahora.getTime() - 60 * 60000);
  props.setProperty('REC_ULTIMA', String(ahora.getTime()));

  var hoy = Utilities.formatDate(ahora, tz, 'yyyy-MM-dd');
  var mins = Number(Utilities.formatDate(ahora, tz, 'H')) * 60 + Number(Utilities.formatDate(ahora, tz, 'm'));
  var span = Math.max(1, Math.round((ahora.getTime() - desde) / 60000));

  // Personas con horario habitual
  var us = hoja_(HOJA_USUARIOS).getDataRange().getValues(), gente = [];
  for (var i = 1; i < us.length; i++) {
    var p = perfil_(us[i]);
    if (p) gente.push({ email: String(us[i][0]).toLowerCase(), perfil: p });
  }
  if (!gente.length) return;

  // Registros y sueño de hoy
  var hechos = {}, suenoHoy = {};
  var reg = hoja_(HOJA_REGISTROS).getDataRange().getValues();
  for (var j = 1; j < reg.length; j++) {
    if (fechaTexto_(reg[j][1]) !== hoy) continue;
    hechos[String(reg[j][0]).toLowerCase() + '|' + horaTexto_(reg[j][2])] = true;
  }
  var sn = hojaSueno_().getDataRange().getValues();
  for (var k = 1; k < sn.length; k++) {
    if (fechaTexto_(sn[k][1]) === hoy) suenoHoy[String(sn[k][0]).toLowerCase()] = { dormir: horaTexto_(sn[k][2]), despertar: horaTexto_(sn[k][3]) };
  }

  // (1) Bloque que acaba de terminar: el último límite :00/:30 dentro de la ventana
  var limite = Math.floor(mins / 30) * 30;
  if (limite > 0 && enVentana_(limite, mins, span)) {
    var inicio = limite - 30, id = hhmm_(inicio), etiqueta = hora12_(inicio) + ' – ' + hora12_(limite);
    var destinos = gente.filter(function (g) {
      if (!despiertoEn_(limite, g.perfil) || hechos[g.email + '|' + id]) return false;
      var s = suenoHoy[g.email];
      if (s) { var w = minDe_(s.despertar), b = minDe_(s.dormir); if (b > w ? inicio + 30 <= w : (inicio >= b && inicio + 30 <= w)) return false; }
      return true;
    }).map(function (g) { return g.email; });
    if (destinos.length) enviarPush_({ titulo: 'La contabilidad de tu tiempo', mensaje: '¿Qué hiciste de ' + etiqueta + '?', ruta: '/e/contabilidad?registrar=1', emails: destinos });
  }

  // (2) y (3) Despertar y acostarse
  var despertar = [], dormir = [];
  gente.forEach(function (g) {
    if (enVentana_(minDe_(g.perfil.despertar), mins, span) && !suenoHoy[g.email]) despertar.push(g.email);
    if (enVentana_(minDe_(g.perfil.dormir), mins, span)) dormir.push(g.email);
  });
  if (despertar.length) enviarPush_({ titulo: 'Buenos días', mensaje: '¿Cuánto dormiste? Anota tu sueño para abrir el día.', ruta: '/e/contabilidad?sueno=1', emails: despertar });
  if (dormir.length) enviarPush_({ titulo: 'Es hora de acostarte', mensaje: 'Descansar también es parte de tu balance.', ruta: '/', emails: dormir });
}
