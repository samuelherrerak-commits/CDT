#!/usr/bin/env python3
"""Genera supabase/seed.sql con el Reto de la Gratitud a partir de maqueta/reto-gratitud.json.
Uso: python3 supabase/generar-seed.py   (cada ejecución sobrescribe el seed)"""
import json, pathlib
raiz = pathlib.Path(__file__).parent.parent
d = json.loads((raiz / 'maqueta' / 'reto-gratitud.json').read_text(encoding='utf8'))
q = lambda s: "'" + str(s).replace("'", "''") + "'"
jb = lambda o: q(json.dumps(o, ensure_ascii=False)) + '::jsonb'
def medio(m):
    tipo, titulo = m.split(':', 1)
    return {'tipo': tipo, 'titulo': titulo}
out = ['-- Generado por supabase/generar-seed.py desde maqueta/reto-gratitud.json. No editar a mano.', 'begin;',
       f"insert into retos (slug, titulo, subtitulo, descripcion, duracion_dias, estado, modo_inicio) values ({q(d['id'])}, {q(d['titulo'])}, {q(d['subtitulo'])}, {q(d['descripcion'])}, {d['duracionDias']}, 'publicado', 'individual');"]
for e in d['etapas']:
    out.append(f"insert into etapas (reto_id, orden, titulo, objetivo, dia_desde, dia_hasta) select id, {e['id']}, {q(e['titulo'])}, {q(e['objetivo'])}, {e['desde']}, {e['hasta']} from retos where slug = {q(d['id'])};")
for x in d['dias']:
    if x['estado'] != 'contenido':
        continue  # los días sin actividad quedan vacíos: el profesor los arma desde el constructor
    medios = [medio(m) for m in x.get('medios', [])]
    pasos = list(x.get('pasos', []))
    if x.get('preguntaGrupo'):
        pasos.append({'tipo': 'grupo', 'titulo': 'Para compartir con el grupo', 'pregunta': x['preguntaGrupo']})
    out.append(
        "insert into actividades (reto_id, etapa_id, dia, titulo, consigna, estado, medios, pasos) "
        f"select r.id, e.id, {x['n']}, {q(x['titulo'])}, {q(x['consigna'])}, 'publicada', {jb(medios)}, {jb(pasos)} "
        f"from retos r join etapas e on e.reto_id = r.id and e.orden = {x['etapa']} where r.slug = {q(d['id'])};")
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
print('seed.sql:', sum(1 for l in out if l.startswith('insert into actividades')), 'actividades,', len(d['etapas']), 'etapas')
