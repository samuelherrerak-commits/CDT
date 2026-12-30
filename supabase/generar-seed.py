#!/usr/bin/env python3
"""Genera supabase/seed.sql con el Reto de la Gratitud (contenido de material/gratitud/reto.json + láminas y audios de medios.json).
Uso: python3 supabase/generar-seed.py   (cada ejecución sobrescribe el seed)"""
import json, pathlib, re
raiz = pathlib.Path(__file__).parent.parent
d = json.loads((raiz / 'maqueta' / 'reto-gratitud.json').read_text(encoding='utf8'))   # metadatos del reto y sus etapas
R = json.loads((raiz / 'material' / 'gratitud' / 'reto.json').read_text(encoding='utf8'))       # contenido de cada día
medios_dia = json.loads((raiz / 'material' / 'gratitud' / 'medios.json').read_text(encoding='utf8'))
q = lambda s: "'" + str(s).replace("'", "''") + "'"
jb = lambda o: q(json.dumps(o, ensure_ascii=False)) + '::jsonb'
quitar = lambda t: re.sub(r'\*\*', '', t).strip()
def titulo_corto(t):
    """Lo destacado en negrita al inicio si es una frase con sentido; si no, la primera oración recortada."""
    m = re.match(r'\*\*(.+?)\*\*', t.strip())
    if m and len(m.group(1).strip(' :.,;')) >= 20: return m.group(1).strip(' :.,;')
    f = re.split(r'(?<=[.!?:])\s', quitar(t))[0].strip(' :.,;')
    return f if len(f) <= 90 else f[:87].rsplit(' ', 1)[0].strip(' :.,;') + '…'
BENDICIONES = re.compile(r'enumera\s+(tus\s+)?bendiciones|lista de diez bendiciones', re.I)
NOCHE = re.compile(r'piedra m[aá]gica|cierre nocturno', re.I)
def paso_de(t):
    plano = quitar(t)
    if BENDICIONES.search(plano[:90]):
        return {'tipo': 'lista', 'titulo': 'Enumera tus 10 bendiciones', 'meta': 10, 'ayuda': 'Una por línea. Escribe por qué estás agradecido por cada una.'}
    if NOCHE.search(plano) and re.search(r'antes de irte a dormir|esta noche|nocturno|antes de dormir', plano, re.I):
        return {'tipo': 'nocturna', 'titulo': 'Piedra Mágica de la noche', 'ayuda': plano}
    corto = titulo_corto(t)
    return {'tipo': 'hacer', 'titulo': corto, 'ayuda': plano if len(plano) > len(corto) + 4 else ''}
def pasos_de(x):
    p = []
    if x.get('preparacion'): p.append({'tipo': 'lectura', 'titulo': 'Para esta noche', 'texto': quitar(x['preparacion'])})
    if x.get('reflexion'): p.append({'tipo': 'lectura', 'titulo': 'Reflexión', 'texto': quitar(x['reflexion'])})
    p += [paso_de(t) for t in x.get('instrucciones', [])]
    for e in x.get('extras', []): p.append({'tipo': 'lectura', 'titulo': e['titulo'], 'texto': quitar(e['texto'])})
    if x.get('nota'): p.append({'tipo': 'lectura', 'titulo': 'Material', 'texto': quitar(x['nota'])})
    if x.get('frase') and x['n'] in (4, 5): p.append({'tipo': 'frase', 'titulo': 'Tu frase del día', 'frase': quitar(x['frase'])})
    if x.get('pregunta'):
        if x.get('opciones'): p.append({'tipo': 'encuesta', 'titulo': x['pregunta'], 'opciones': x['opciones']})
        else: p.append({'tipo': 'reflexion', 'titulo': x['pregunta']})
    return p
def medios_de(n):
    # Las láminas son las de Johanna rediseñadas; los audios, los que ella grabó ese día. Las URL son privadas por obscuridad y
    # solo salen de la base de datos a quien ya le toca el día (la política de actividades).
    return [{'tipo': m['tipo'], 'titulo': m['titulo'], 'url': m['url'], **({'alt': m['alt']} if m.get('alt') else {}), **({'segundos': m['segundos']} if m.get('segundos') else {})} for m in medios_dia.get(str(n), [])]
TEMAS = json.loads((raiz / 'material' / 'gratitud' / 'temas.json').read_text(encoding='utf8'))
def tema_de(n): return TEMAS.get(str(n), {})
etapa_de = {x['n']: x['etapa'] for x in R['dias']}
out = ['-- Generado por supabase/generar-seed.py desde material/gratitud/reto.json y medios.json. No editar a mano.', 'begin;',
       f"insert into retos (slug, titulo, subtitulo, descripcion, duracion_dias, estado, modo_inicio) values ({q(d['id'])}, {q(d['titulo'])}, {q(d['subtitulo'])}, {q(d['descripcion'])}, {d['duracionDias']}, 'publicado', 'individual');"]
for e in d['etapas']:
    out.append(f"insert into etapas (reto_id, orden, titulo, objetivo, dia_desde, dia_hasta) select id, {e['id']}, {q(e['titulo'])}, {q(e['objetivo'])}, {e['desde']}, {e['hasta']} from retos where slug = {q(d['id'])};")
filas = []
SIN_INTRO = 'Sigue los pasos de hoy, uno a la vez. Tómate tu tiempo: lo que escribas se guarda solo.'
for x in R['dias']:
    pasos = pasos_de(x)
    if not pasos and not x.get('intro'): continue   # días sin contenido: el profesor los arma desde el constructor
    consigna = x.get('intro') or SIN_INTRO
    out.append(
        "insert into actividades (reto_id, etapa_id, dia, titulo, consigna, estado, medios, pasos, tema) "
        f"select r.id, e.id, {x['n']}, {q(x['titulo'])}, {q(consigna)}, 'publicada', {jb(medios_de(x['n']))}, {jb(pasos)}, {jb(tema_de(x['n']))} "
        f"from retos r join etapas e on e.reto_id = r.id and e.orden = {x['etapa']} where r.slug = {q(d['id'])};")
    filas.append((x['n'], x['etapa'], x['titulo'], consigna, medios_de(x['n']), pasos, tema_de(x['n'])))
# El reto también es un producto del catálogo. Precio 0 = gratis hasta que MTH decida; el temario es público (sin el contenido de los días).
beneficios = [
    f"Una actividad guiada cada día, durante {d['duracionDias']} días",
    f"Tus {d['reglas']['bendicionesPorDia']} bendiciones al amanecer y la piedra mágica antes de dormir",
    'Tres etapas: contar las bendiciones, agradecer por adelantado y dar con gratitud',
    'Un resumen al terminar cada día y tu avance a la vista',
]
temario = [{'titulo': e['titulo'], 'detalle': e['objetivo'], 'dias': f"Días {e['desde']} a {e['hasta']}"} for e in d['etapas']]
out.append(
    "insert into productos (slug, tipo, titulo, resumen, descripcion, reto_id, precio_centavos, moneda, color, beneficios, temario, publicado, destacado, orden) "
    f"select 'reto-gratitud-2026', 'reto', {q(d['titulo'])}, {q(d['subtitulo'])}, {q(d['descripcion'])}, id, 0, 'USD', 'brand', {jb(beneficios)}, {jb(temario)}, true, true, 1 "
    f"from retos where slug = {q(d['id'])};")
out.append('commit;')
(raiz / 'supabase' / 'seed.sql').write_text('\n'.join(out) + '\n', encoding='utf8')

# Script de actualización para un proyecto que YA tiene el reto cargado: no borra el reto, las inscripciones ni las entregas.
# Actualiza los días que existen, crea los que faltan y quita solo los días que ya no están en el contenido y nadie ha entregado.
upd = ['-- Generado por supabase/generar-seed.py. Pega esto en el SQL Editor del proyecto MTH. Se puede ejecutar varias veces.',
       '-- Actualiza el contenido del Reto de la Gratitud sin tocar inscripciones ni entregas.', 'begin;']
for n, etapa, titulo, consigna, medios, pasos, tema in filas:
    upd.append(
        "insert into actividades (reto_id, etapa_id, dia, titulo, consigna, estado, medios, pasos, tema) "
        f"select r.id, e.id, {n}, {q(titulo)}, {q(consigna)}, 'publicada', {jb(medios)}, {jb(pasos)}, {jb(tema)} "
        f"from retos r join etapas e on e.reto_id = r.id and e.orden = {etapa} where r.slug = {q(d['id'])} "
        "on conflict (reto_id, dia) do update set etapa_id = excluded.etapa_id, titulo = excluded.titulo, consigna = excluded.consigna, "
        "estado = excluded.estado, medios = excluded.medios, pasos = excluded.pasos, tema = excluded.tema;")
dias = ', '.join(str(f[0]) for f in filas)
upd.append(f"delete from actividades a using retos r where r.id = a.reto_id and r.slug = {q(d['id'])} and a.dia not in ({dias}) "
           "and not exists (select 1 from entregas e where e.actividad_id = a.id);")
upd.append('commit;')
(raiz / 'supabase' / 'actualizar-reto-gratitud.sql').write_text('\n'.join(upd) + '\n', encoding='utf8')
print('seed.sql:', sum(1 for l in out if l.startswith('insert into actividades')), 'actividades,', len(d['etapas']), 'etapas')
