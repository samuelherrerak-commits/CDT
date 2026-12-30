#!/usr/bin/env python3
"""Diseño editorial del Reto de la Gratitud (carruseles 1080x1350).
Colores planos, retícula, tarjetas con borde, numeración grande, marcador amarillo e ilustraciones
Open Doodles (dominio público, Pablo Stanley) recoloreadas con la paleta de MTH."""
import json, re, subprocess, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
import construir as C

EXTRA = Path('/tmp/claude-0/s/756610580077/scratchpad/fuentes/node_modules/@fontsource')
def ff(fam, arch, peso): return f"@font-face{{font-family:'{fam}';font-weight:{peso};src:url('{(EXTRA / arch).as_uri()}') format('woff2')}}"
CSS = (C.BASE + ff('Mono', 'ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', 500) + ff('Mono', 'ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 400)
       + ff('Brush', 'caveat-brush/files/caveat-brush-latin-400-normal.woff2', 400))
ILU = AQUI.parent / 'ilustraciones'
PAPEL, TINTA, AMARILLO = '#F6F1E8', '#1A1A1A', '#FFD35A'
LOGO = C.LOGO

def doodle(nombre, color):
    s = (ILU / f'{nombre}.svg').read_text(encoding='utf8').replace('#FF5678', color)
    return s.replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%" ', 1)

# Mundo de color por día: fondo plano, tinta sobre ese fondo, color de la ropa del personaje, blob y marcador
PALETA = {
 'naranja': dict(bg='#E8471F', fg='#FFF6EA', blob='#F6D2BF', ropa='#E8471F', hl=AMARILLO),
 'indigo':  dict(bg='#2F3A8F', fg='#F6F0E4', blob='#D5D9F2', ropa='#2F3A8F', hl=AMARILLO),
 'azul':    dict(bg='#2F7378', fg='#FFFBF3', blob='#CBE3E1', ropa='#2F7378', hl=AMARILLO),
 'amarillo':dict(bg='#F2B63D', fg='#1A1A1A', blob='#FBE3A6', ropa='#E8471F', hl='#FFFFFF'),
 'verde':   dict(bg='#356B4F', fg='#FFFBF3', blob='#CFE5D6', ropa='#356B4F', hl=AMARILLO),
}
# día -> (color, ilustración, etiqueta opcional de la portada)
DIAS = {
 1: ('naranja', 'sittingreading', 'Al despertar'), 2: ('indigo', 'levitate', 'Antes de dormir'), 3: ('verde', 'doggie', 'Con tus fotos'),
 4: ('azul', 'meditating', 'Durante el día'), 5: ('amarillo', 'unboxing', 'Con tu billete'), 6: ('naranja', 'coffee', 'En el trabajo'),
 7: ('indigo', 'groovy', 'Un día sin quejas'), 8: ('verde', 'icecream', 'Al comer y beber'), 13: ('azul', 'selfie', 'Con tu diario'),
 14: ('amarillo', 'swinging', 'Al comenzar el día'), 15: ('naranja', 'readingside', 'Reflexión'), 16: ('indigo', 'running', 'Tu salud'),
 17: ('verde', 'dancing', 'Con tu cheque'), 18: ('azul', 'chilling', 'Reflexión'), 20: ('amarillo', 'loving', 'Respira y agradece'),
 21: ('naranja', 'jumping', 'Hoy, 25 de diciembre'), 22: ('indigo', 'plant', 'Tus 10 deseos'), 23: ('verde', 'float', 'Todo el día'),
 24: ('azul', 'petting', 'Con sus fotos'), 25: ('amarillo', 'strolling', 'Hoy'), 26: ('naranja', 'clumsy', 'Hoy'),
}
M = {}
for _n, (_c, _i, _t) in DIAS.items():
    M[_n] = dict(PALETA[_c], ilu=_i, momento=_t, tinta_hl=TINTA)

def base(fondo, cuerpo, extra=''):
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}html{{height:1350px;overflow:hidden}}body{{width:1080px;height:1350px;position:relative;overflow:hidden;background:{fondo};font-family:Inter,sans-serif}}.mono{{font-family:Mono,monospace;letter-spacing:.06em;text-transform:uppercase}}{extra}</style><div style="position:absolute;inset:0;overflow:hidden">{cuerpo}</div>'

def plano(t): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', C.md(t).replace('<br>', ' '))).strip()
def marcador(txt, m): return f'<span style="background:linear-gradient(transparent 52%,{m["hl"]} 52%,{m["hl"]} 90%,transparent 90%);color:{m["tinta_hl"]};padding:0 .06em">{txt}</span>'
HL = lambda m: f'.t strong{{font-weight:700;background:linear-gradient(transparent 58%,{AMARILLO} 58%,{AMARILLO} 92%,transparent 92%)}}'

def tam_titulo(t): n = len(t); return 154 if n <= 14 else 128 if n <= 22 else 106 if n <= 30 else 90
def portada(d, m, total):
    palabras = d['titulo'].split(); ult = palabras[-1]; resto = ' '.join(palabras[:-1])
    titulo = (C.esc(resto) + ' ' if resto else '') + marcador(C.esc(ult), m)
    etiqueta = f'<span class="mono" style="position:absolute;left:34px;top:30px;background:{TINTA};color:#FBF8F2;font-size:21px;padding:9px 20px;border-radius:999px">{C.esc(m["momento"])}</span>' if m.get('momento') else ''
    return base(m['bg'], f"""
<div style="position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center">
 <div style="background:#FBF8F2;border-radius:999px;padding:12px 26px 12px 22px;display:flex;align-items:center"><img src="{LOGO}" style="height:50px"></div>
 <span class="mono" style="font-size:24px;font-weight:500;color:{m['fg']}">Día {d['n']:02d} / 28</span></div>
<div style="position:absolute;left:64px;right:64px;top:176px;bottom:120px;display:flex;flex-direction:column">
<h1 style="font-size:{tam_titulo(d['titulo'])}px;line-height:.94;font-weight:600;letter-spacing:-.035em;color:{m['fg']};flex:none">{titulo}</h1>
<div style="flex:1;margin-top:44px;position:relative;background:#FBF8F2;border-radius:64px;border:4px solid {TINTA};overflow:hidden">
 <div style="position:absolute;left:50%;top:54%;height:84%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:{m['blob']}"></div>
 <div style="position:absolute;inset:34px 20px 0 20px">{doodle(m['ilu'], m['ropa'])}</div>{etiqueta}</div></div>
<div style="position:absolute;left:64px;right:64px;bottom:50px;display:flex;justify-content:space-between;align-items:center">
 <span class="mono" style="font-size:20px;color:{m['fg']}">El poder de la Gratitud · Cuarta edición 2026</span>
 <span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:21px;padding:11px 24px;border-radius:999px">Desliza →</span></div>""")

def cabecera(n, total): return f"""<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{TINTA}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{n:02d} / {total:02d}</span></div><div style="position:absolute;left:64px;right:64px;top:96px;height:3px;background:{TINTA}"></div>"""
def cab_color(m, n, total): return f'<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{m["fg"]}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{n:02d} / {total:02d}</span></div>'
def pie(): return f'<div style="position:absolute;left:64px;right:64px;bottom:48px;display:flex;justify-content:space-between;align-items:center;color:{TINTA}"><span class="mono" style="font-size:19px">@soyjohannarodriguez</span><img src="{LOGO}" style="height:44px"></div>'
def titulo_dia(d, m):
    fs = 60 if len(d['titulo']) <= 22 else 46 if len(d['titulo']) <= 32 else 40
    return f'<div style="position:absolute;left:64px;right:64px;top:128px;display:flex;align-items:center;gap:22px"><span class="mono" style="flex:none;background:{m["bg"]};color:{m["fg"]};font-size:24px;font-weight:500;padding:11px 24px;border-radius:999px">Día {d["n"]}</span><span style="font-size:{fs}px;font-weight:600;letter-spacing:-.025em;color:{TINTA};line-height:1.02">{C.esc(d["titulo"])}</span></div>'

def trocear(texto, limite=600):
    frases = re.split(r'(?<=[.!?…])\s+', texto.strip()); out, cur = [], ''
    for f in frases:
        if cur and len(cur) + len(f) + 1 > limite: out.append(cur); cur = f
        else: cur = (cur + ' ' + f).strip()
    if cur: out.append(cur)
    return out

def pasos_slides(d, m, ini, total):
    ps = d.get('instrucciones', [])
    if not ps: return []
    grupos, cur, n = [], [], 0
    for k, p in enumerate(ps):
        if cur and n + len(p) > 520: grupos.append(cur); cur, n = [], 0
        cur.append((k + 1, p)); n += len(p)
    grupos.append(cur); out = []
    for gi, g in enumerate(grupos):
        t = sum(len(x[1]) for x in g); fs = 42 if t < 240 else 39 if t < 360 else 36
        tarjetas = ''.join(f'<div style="display:flex;gap:28px;align-items:flex-start;background:#FFFFFF;border:3px solid {TINTA};border-radius:42px;padding:26px 34px;margin-top:{0 if i == 0 else 18}px"><span class="num" style="flex:none;width:74px;height:74px;font-size:36px;font-family:Jost;background:{m["bg"]};color:{m["fg"]};border:3px solid {TINTA}">{k}</span><div class="t" style="font-size:{fs}px;line-height:1.34;color:{TINTA};padding-top:6px">{C.md(p)}</div></div>' for i, (k, p) in enumerate(g))
        html = base(PAPEL, f"{cabecera(ini + gi, total)}{titulo_dia(d, m)}<div id='caja' style='position:absolute;left:64px;right:64px;top:262px'>{tarjetas}</div>{pie()}", HL(m))
        out.append((html, f"Día {d['n']}, {d['titulo']}. " + ' '.join(f'{k}. {plano(p)}' for k, p in g)))
    return out

def texto_slide(d, m, i, total, etiqueta, titulo, texto, doodle_ok=True, ilu='levitate', col='#FBF8F2'):
    """Tarjeta crema sobre el color del día: introducciones, oraciones, reflexiones y notas."""
    n = len(texto); fs = 46 if n < 300 else 40 if n < 480 else 36 if n < 650 else 32
    cab = f'<p class="disp" style="font-size:60px;line-height:1.05;font-weight:600;letter-spacing:-.025em;margin-top:30px;color:{TINTA}">{C.esc(titulo)}</p>' if titulo else ''
    parrafos = ''.join(f'<p style="margin-top:{0 if k == 0 else 20}px">{C.esc(x)}</p>' for k, x in enumerate(texto.split('\n')))
    ilus = f'<div style="position:absolute;right:64px;bottom:96px;width:430px;height:322px">{doodle(ilu, col)}</div>' if doodle_ok and not titulo and n < 330 else ''
    html = base(m['bg'], f"""{cab_color(m, i, total)}
<div id="caja" style="position:absolute;left:64px;right:64px;top:150px;background:#FBF8F2;border:4px solid {TINTA};border-radius:64px;padding:50px 54px 54px">
 <span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:22px;padding:9px 22px;border-radius:999px">{C.esc(etiqueta)}</span>{cab}
 <div style="font-size:{fs}px;line-height:1.38;margin-top:30px;color:#2c2923">{parrafos}</div></div>{ilus}
<span class="mono" style="position:absolute;left:64px;bottom:48px;font-size:19px;color:{m['fg']}">@soyjohannarodriguez</span>""")
    return html, f"Día {d['n']}, {d['titulo']}. {etiqueta}. {(titulo + '. ') if titulo else ''}{texto.replace(chr(10), ' ')}"

def pregunta_slide(d, m, i, total):
    ops = ''.join(f'<span class="mono" style="background:#FBF8F2;border:3px solid {TINTA};font-size:26px;padding:12px 28px;border-radius:999px;color:{TINTA}">{C.esc(o)}</span>' for o in d.get('opciones', []))
    html = base(m['bg'], f"""{cab_color(m, i, total)}
<div style="position:absolute;left:64px;right:64px;top:170px"><span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:22px;padding:9px 22px;border-radius:999px">Para reflexionar</span>
<p style="font-size:{88 if len(d['pregunta']) < 60 else 72}px;line-height:1.02;font-weight:600;letter-spacing:-.03em;margin-top:40px;color:{m['fg']}">{C.esc(d['pregunta'])}</p>
<div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:44px">{ops}</div></div>
<div style="position:absolute;right:40px;bottom:96px;width:470px;height:352px">{doodle('sitting', '#FBF8F2')}</div>
<span class="mono" style="position:absolute;left:64px;bottom:48px;font-size:19px;color:{m['fg']}">@soyjohannarodriguez</span>""")
    return html, f"Día {d['n']}. Para reflexionar: {d['pregunta']} " + ' '.join(d.get('opciones', []))

def reflexion_slide(d, m, i, total):
    html = base(m['bg'], f"""{cab_color(m, i, total)}
<div style="position:absolute;left:64px;right:64px;top:170px"><span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:22px;padding:9px 22px;border-radius:999px">Reflexión</span>
<p style="font-size:{62 if len(d['reflexion']) < 220 else 50}px;line-height:1.1;font-weight:600;letter-spacing:-.025em;margin-top:40px;color:{m['fg']}">«{C.esc(d['reflexion'])}»</p></div>
<div style="position:absolute;right:64px;bottom:96px;width:470px;height:352px">{doodle('loving', '#FBF8F2')}</div>
<span class="mono" style="position:absolute;left:64px;bottom:48px;font-size:19px;color:{m['fg']}">@soyjohannarodriguez</span>""")
    return html, f"Día {d['n']}. Reflexión: {d['reflexion']}"

def frase_slide(d, m, i, total, estilo):
    cab = f'{cabecera(i, total)}'
    if estilo == 'poster':
        pal = C.esc(d['frase']).split(' '); pal[-1] = pal[-1].replace('viv@', 'viv<span style="font-family:Jost">@</span>')
        txt = ' '.join(pal[:-1]) + ' ' + marcador(pal[-1], m)
        html = base(PAPEL, f"""{cab}<p style="position:absolute;left:64px;right:64px;top:170px;font-size:128px;line-height:1;font-weight:600;letter-spacing:-.035em;color:{TINTA}">{txt}</p>
<div style="position:absolute;left:64px;right:64px;top:790px;height:430px;background:{m['bg']};border:4px solid {TINTA};border-radius:64px;overflow:hidden"><div style="position:absolute;left:50%;top:50%;width:560px;height:440px;margin:-220px 0 0 -280px">{doodle('loving', '#FBF8F2')}</div></div>{pie()}""")
        return html, f"Día {d['n']}. {d['frase']}"
    html = base(m['bg'], f"""{cabecera(i, total)}
<div style="position:absolute;left:150px;top:190px;width:780px;height:780px;background:#FFF4B8;border:4px solid {TINTA};box-shadow:16px 16px 0 {TINTA};transform:rotate(-3deg);padding:112px 60px 50px;display:flex;align-items:center;justify-content:center;text-align:center">
 <div style="position:absolute;left:0;right:0;top:0;height:70px;background:#FFE27A;border-bottom:4px solid {TINTA}"></div>
 <p style="font-family:Brush;font-size:98px;line-height:1.06;color:{TINTA}">{C.esc(d['frase']).upper().rstrip('.')}.</p></div>
<p style="position:absolute;left:64px;right:64px;top:1060px;font-size:42px;line-height:1.25;font-weight:600;letter-spacing:-.02em;color:{TINTA}">Escríbelo en un Post-it y pégalo a tu billete.</p>{pie()}""")
    return html, f"Día {d['n']}. {d['frase']}"

def carrusel(d):
    """Lista de (html, texto alternativo). La portada va primero; el resto depende de lo que tenga el día."""
    m = M[d['n']]
    def cuerpo(total):
        out, i = [], 2
        def agregar(par):
            nonlocal i; out.append(par); i += 1
        if d.get('intro'):
            for k, trozo in enumerate(trocear(d['intro'].replace('\n', ' ¶ '))): agregar(texto_slide(d, m, i, total, 'Hoy' if k == 0 else 'Hoy · sigue', None, trozo.replace(' ¶ ', '\n').replace('¶ ', '').replace(' ¶', ''), ilu='coffee'))
        if d.get('preparacion'):
            a, _, b = d['preparacion'].partition('(')
            agregar(texto_slide(d, m, i, total, 'Para esta noche', a.strip(), ('(' + b) if b else '', ilu='levitate'))
        if d.get('reflexion'): agregar(reflexion_slide(d, m, i, total))
        for k, (h, alt) in enumerate(pasos_slides(d, m, i, total)): agregar((h, alt))
        for x in d.get('extras', []):
            for k, trozo in enumerate(trocear(x['texto'].replace('\n', ' \n'), 620) if len(x['texto']) > 650 else [x['texto']]):
                agregar(texto_slide(d, m, i, total, x['titulo'] if k == 0 else x['titulo'] + ' · sigue', None, trozo.replace(' \n', '\n'), doodle_ok=False))
        if d.get('nota'): agregar(texto_slide(d, m, i, total, 'Material', None, plano(d['nota']), ilu='dancing'))
        if d.get('frase') and d['n'] in (4, 5): agregar(frase_slide(d, m, i, total, 'poster' if d['n'] == 4 else 'postit'))
        if d.get('pregunta'): agregar(pregunta_slide(d, m, i, total))
        return out
    total = 1 + len(cuerpo(99))
    return [(portada(d, m, total), f"Día {d['n']}: {d['titulo']}. El poder de la Gratitud, cuarta edición 2026.")] + cuerpo(total)

def dias_con_imagen():
    return [d for d in C.D['dias'] if d['n'] in M and (d.get('instrucciones') or d.get('intro') or d.get('reflexion'))]

def main(salida):
    salida = Path(salida); (salida / 'html').mkdir(parents=True, exist_ok=True); (salida / 'png').mkdir(exist_ok=True)
    trabajos, alts = [], {}
    for d in dias_con_imagen():
        for k, (h, alt) in enumerate(carrusel(d), 1):
            p = salida / 'html' / f"dia-{d['n']:02d}-{k}.html"; p.write_text(h, encoding='utf8')
            trabajos.append({'html': p.as_uri(), 'out': str(salida / 'png' / f"dia-{d['n']:02d}-{k}.png"), 'tipo': 'png'})
            alts[f"{d['n']}-{k}"] = alt
    (salida / 'trabajos.json').write_text(json.dumps(trabajos), encoding='utf8')
    (salida / 'alts.json').write_text(json.dumps(alts, ensure_ascii=False, indent=1), encoding='utf8')
    subprocess.run(['node', str(AQUI.parent / 'render.mjs'), str(salida / 'trabajos.json')], check=True)
if __name__ == '__main__': main(sys.argv[1])
