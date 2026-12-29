/**
 * LATIDO — evita que los proyectos gratuitos de Supabase se pausen por inactividad.
 * Supabase pausa un proyecto gratuito tras 7 días sin actividad. Este script lo "toca" una vez al día
 * llamando a la función pública latido() (solo devuelve la hora del servidor; no lee ni escribe datos).
 *
 * Va en un proyecto de Apps Script PROPIO (script.google.com → Nuevo proyecto), independiente del backend
 * de la contabilidad del tiempo, que se va a retirar.
 *
 * Configuración (Configuración del proyecto → Propiedades de la secuencia de comandos):
 *   PROYECTOS = [{"nombre":"MTH","url":"https://XXXX.supabase.co","key":"sb_publishable_..."}]
 *   AVISO_EMAIL = (opcional) correo al que avisar si un latido falla
 * La clave "publishable" es pública por diseño (va también dentro del sitio web); NO uses la secret ni la service_role.
 *
 * Instalación: pega este archivo, ejecuta una vez instalarLatido() y acepta los permisos.
 * Para probar sin esperar: ejecuta latido().
 */
function latido() {
  var props = PropertiesService.getScriptProperties();
  var proyectos = JSON.parse(props.getProperty('PROYECTOS') || '[]');
  if (!proyectos.length) throw new Error('Falta la propiedad PROYECTOS.');
  var fallos = [];
  proyectos.forEach(function (p) {
    try {
      var r = UrlFetchApp.fetch(p.url.replace(/\/$/, '') + '/rest/v1/rpc/latido', {
        method: 'post',
        contentType: 'application/json',
        payload: '{}',
        headers: { apikey: p.key, Authorization: 'Bearer ' + p.key },
        muteHttpExceptions: true,
      });
      var code = r.getResponseCode();
      if (code !== 200) throw new Error('HTTP ' + code + ': ' + r.getContentText().slice(0, 200));
      console.log('OK ' + p.nombre + ' → ' + r.getContentText());
    } catch (e) {
      console.error('FALLÓ ' + p.nombre + ': ' + e.message);
      fallos.push(p.nombre + ': ' + e.message);
    }
  });
  var aviso = props.getProperty('AVISO_EMAIL');
  if (fallos.length && aviso) {
    MailApp.sendEmail(aviso, 'Latido de Supabase: falló', fallos.join('\n') + '\n\nSi el proyecto aparece pausado, restáuralo desde el panel de Supabase.');
  }
  if (fallos.length) throw new Error(fallos.join(' | '));
}

/** Crea el disparador diario (entre las 5 y las 6 a.m.). Es seguro ejecutarla varias veces. */
function instalarLatido() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'latido') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('latido').timeBased().everyDays(1).atHour(5).create();
  latido(); // primera llamada ahora mismo, para comprobar que la configuración sirve
}
