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
M = {
 1: dict(bg='#E8471F', fg='#FFF6EA', blob='#F6D2BF', ropa='#E8471F', hl=AMARILLO, ilu='sittingreading', momento='Al despertar', tinta_hl=TINTA),
 2: dict(bg='#2F3A8F', fg='#F6F0E4', blob='#D5D9F2', ropa='#2F3A8F', hl=AMARILLO, ilu='levitate', momento='Antes de dormir', tinta_hl=TINTA),
 4: dict(bg='#2F7378', fg='#FFFBF3', blob='#CBE3E1', ropa='#2F7378', hl=AMARILLO, ilu='meditating', momento='Durante el día', tinta_hl=TINTA),
 5: dict(bg='#F2B63D', fg='#1A1A1A', blob='#FBE3A6', ropa='#E8471F', hl='#FFFFFF', ilu='unboxing', momento='Durante el día', tinta_hl=TINTA),
}

def base(fondo, cuerpo, extra=''):
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}html{{height:1350px;overflow:hidden}}body{{width:1080px;height:1350px;position:relative;overflow:hidden;background:{fondo};font-family:Inter,sans-serif}}.mono{{font-family:Mono,monospace;letter-spacing:.06em;text-transform:uppercase}}{extra}</style><div style="position:absolute;inset:0;overflow:hidden">{cuerpo}</div>'

def marcador(txt, m): return f'<span style="background:linear-gradient(transparent 52%,{m["hl"]} 52%,{m["hl"]} 90%,transparent 90%);color:{m["tinta_hl"]};padding:0 .06em">{txt}</span>'

def portada(d, m, total):
    palabras = d['titulo'].split(); ult = palabras[-1]; resto = ' '.join(palabras[:-1])
    titulo = (C.esc(resto) + ' ' if resto else '') + marcador(C.esc(ult), m)
    return base(m['bg'], f"""
<div style="position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center">
 <div style="background:#FBF8F2;border-radius:999px;padding:12px 26px 12px 22px;display:flex;align-items:center"><img src="{LOGO}" style="height:50px"></div>
 <span class="mono" style="font-size:24px;font-weight:500;color:{m['fg']}">Día {d['n']:02d} / 28</span></div>
<div style="position:absolute;left:64px;right:64px;top:176px;bottom:120px;display:flex;flex-direction:column">
<h1 style="font-size:154px;line-height:.94;font-weight:600;letter-spacing:-.035em;color:{m['fg']};flex:none">{titulo}</h1>
<div style="flex:1;margin-top:44px;position:relative;background:#FBF8F2;border-radius:64px;border:4px solid {TINTA};overflow:hidden">
 <div style="position:absolute;left:50%;top:54%;height:84%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:{m['blob']}"></div>
 <div style="position:absolute;inset:34px 20px 0 20px">{doodle(m['ilu'], m['ropa'])}</div>
 <span class="mono" style="position:absolute;left:34px;top:30px;background:{TINTA};color:#FBF8F2;font-size:21px;padding:9px 20px;border-radius:999px">{C.esc(m['momento'])}</span></div></div>
<div style="position:absolute;left:64px;right:64px;bottom:50px;display:flex;justify-content:space-between;align-items:center">
 <span class="mono" style="font-size:20px;color:{m['fg']}">El poder de la Gratitud · Cuarta edición 2026</span>
 <span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:21px;padding:11px 24px;border-radius:999px">Desliza →</span></div>""")

def cabecera(m, n, total):
    return f"""<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{TINTA}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{n:02d} / {total:02d}</span></div><div style="position:absolute;left:64px;right:64px;top:96px;height:3px;background:{TINTA}"></div>"""
def pie(): return f'<div style="position:absolute;left:64px;right:64px;bottom:48px;display:flex;justify-content:space-between;align-items:center;color:{TINTA}"><span class="mono" style="font-size:19px">@soyjohannarodriguez</span><img src="{LOGO}" style="height:44px"></div>'
def titulo_dia(d, m): return f'<div style="position:absolute;left:64px;right:64px;top:128px;display:flex;align-items:center;gap:22px"><span class="mono" style="background:{m["bg"]};color:{m["fg"]};font-size:24px;font-weight:500;padding:11px 24px;border-radius:999px">Día {d["n"]}</span><span style="font-size:60px;font-weight:600;letter-spacing:-.025em;color:{TINTA};line-height:1">{C.esc(d["titulo"])}</span></div>'
HL = lambda m: f'.t strong{{font-weight:700;background:linear-gradient(transparent 58%,{AMARILLO} 58%,{AMARILLO} 92%,transparent 92%)}}'

def pasos_slides(d, m, ini, total):
    ps = d['instrucciones']; grupos, cur, n = [], [], 0
    for k, p in enumerate(ps):
        if cur and n + len(p) > 520: grupos.append(cur); cur, n = [], 0
        cur.append((k + 1, p)); n += len(p)
    grupos.append(cur); out = []
    for gi, g in enumerate(grupos):
        t = sum(len(x[1]) for x in g); fs = 42 if t < 240 else 39 if t < 360 else 36
        tarjetas = ''.join(f'<div style="display:flex;gap:28px;align-items:flex-start;background:#FFFFFF;border:3px solid {TINTA};border-radius:42px;padding:26px 34px;margin-top:{0 if i == 0 else 18}px"><span class="num" style="width:74px;height:74px;font-size:36px;font-family:Jost;background:{m["bg"]};color:{m["fg"]};border:3px solid {TINTA}">{k}</span><div class="t" style="font-size:{fs}px;line-height:1.34;color:{TINTA};padding-top:6px">{C.md(p)}</div></div>' for i, (k, p) in enumerate(g))
        out.append(base(PAPEL, f"{cabecera(m, ini + gi, total)}{titulo_dia(d, m)}<div style='position:absolute;left:64px;right:64px;top:262px'>{tarjetas}</div>{pie()}", HL(m)))
    return out

def prep_slide(d, m, i, total):
    a, _, b = d['preparacion'].partition('(')
    return base(m['bg'], f"""<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{m['fg']}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{i:02d} / {total:02d}</span></div>
<div style="position:absolute;left:64px;right:64px;top:150px;background:#FBF8F2;border:4px solid {TINTA};border-radius:64px;padding:54px 54px 58px">
 <span class="mono" style="background:{TINTA};color:#FBF8F2;font-size:22px;padding:9px 22px;border-radius:999px">Para esta noche</span>
 <p style="font-size:68px;line-height:1.06;font-weight:600;letter-spacing:-.025em;margin-top:34px;color:{TINTA}">{C.esc(a.strip())}</p>
 <p style="font-size:36px;line-height:1.42;margin-top:30px;color:#3a362e">{C.esc(('(' + b) if b else '')}</p></div>
<div style="position:absolute;right:64px;bottom:96px;width:470px;height:352px">{doodle('levitate', '#FBF8F2')}</div>
<span class="mono" style="position:absolute;left:64px;bottom:48px;font-size:19px;color:{m['fg']}">@soyjohannarodriguez</span>""")

def frase_slide(d, m, i, total, estilo):
    cab = f'<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{TINTA}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{i:02d} / {total:02d}</span></div><div style="position:absolute;left:64px;right:64px;top:96px;height:3px;background:{TINTA}"></div>'
    if estilo == 'poster':
        pal = C.esc(d['frase']).split(' '); pal[-1] = pal[-1].replace('viv@', 'viv<span style="font-family:Jost">@</span>')
        txt = ' '.join(pal[:-1]) + ' ' + marcador(pal[-1], m)
        return base(PAPEL, f"""{cab}<p style="position:absolute;left:64px;right:64px;top:170px;font-size:128px;line-height:1;font-weight:600;letter-spacing:-.035em;color:{TINTA}">{txt}</p>
<div style="position:absolute;left:64px;right:64px;top:790px;height:430px;background:{m['bg']};border:4px solid {TINTA};border-radius:64px;overflow:hidden"><div style="position:absolute;left:50%;top:50%;width:560px;height:440px;margin:-220px 0 0 -280px">{doodle('loving', '#FBF8F2')}</div></div>{pie()}""")
    return base(m['bg'], f"""<div style="position:absolute;left:64px;right:64px;top:54px;display:flex;justify-content:space-between;color:{TINTA}"><span class="mono" style="font-size:20px">El poder de la Gratitud</span><span class="mono" style="font-size:20px">{i:02d} / {total:02d}</span></div><div style="position:absolute;left:64px;right:64px;top:96px;height:3px;background:{TINTA}"></div>
<div style="position:absolute;left:150px;top:190px;width:780px;height:780px;background:#FFF4B8;border:4px solid {TINTA};box-shadow:16px 16px 0 {TINTA};transform:rotate(-3deg);padding:112px 60px 50px;display:flex;align-items:center;justify-content:center;text-align:center">
 <div style="position:absolute;left:0;right:0;top:0;height:70px;background:#FFE27A;border-bottom:4px solid {TINTA}"></div>
 <p style="font-family:Brush;font-size:98px;line-height:1.06;color:{TINTA}">{C.esc(d['frase']).upper().rstrip('.')}.</p></div>
<p style="position:absolute;left:64px;right:64px;top:1060px;font-size:42px;line-height:1.25;font-weight:600;letter-spacing:-.02em;color:{TINTA}">Escríbelo en un Post-it y pégalo a tu billete.</p>{pie()}""")

def carrusel(d):
    m = M[d['n']]; extras = (['prep'] if d.get('preparacion') else []) + (['frase'] if d.get('frase') and d['n'] in (4, 5) else [])
    n_pasos = len(pasos_slides(d, m, 2, 99)); total = 1 + len(extras) + n_pasos
    ini = 2 + (1 if d.get('preparacion') else 0)
    out = [portada(d, m, total)]
    if d.get('preparacion'): out.append(prep_slide(d, m, 2, total))
    out += pasos_slides(d, m, ini, total)
    if d.get('frase') and d['n'] in (4, 5): out.append(frase_slide(d, m, total, total, 'poster' if d['n'] == 4 else 'postit'))
    return out

def main(salida):
    salida = Path(salida); (salida / 'html').mkdir(parents=True, exist_ok=True); (salida / 'png').mkdir(exist_ok=True)
    trabajos = []
    for d in C.D['dias']:
        if d['n'] not in M: continue
        for k, h in enumerate(carrusel(d), 1):
            p = salida / 'html' / f"dia-{d['n']:02d}-{k}.html"; p.write_text(h, encoding='utf8')
            trabajos.append({'html': p.as_uri(), 'out': str(salida / 'png' / f"dia-{d['n']:02d}-{k}.png"), 'tipo': 'png'})
    (salida / 'trabajos.json').write_text(json.dumps(trabajos), encoding='utf8')
    subprocess.run(['node', str(AQUI.parent / 'render.mjs'), str(salida / 'trabajos.json')], check=True)
if __name__ == '__main__': main(sys.argv[1])
