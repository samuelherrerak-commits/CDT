#!/usr/bin/env python3
"""Propuesta de diseño creativo (carruseles 1080x1350) para el Reto de la Gratitud."""
import json, re, subprocess, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
import construir as C   # reutiliza datos, fuentes y md()

FUENTES_EXTRA = Path('/tmp/claude-0/s/756610580077/scratchpad/fuentes/node_modules/@fontsource')
def ff(fam, arch): return f"@font-face{{font-family:'{fam}';src:url('{(FUENTES_EXTRA / arch).as_uri()}') format('woff2')}}"
CSS = C.BASE + ff('Kaushan', 'kaushan-script/files/kaushan-script-latin-400-normal.woff2') + ff('Brush', 'caveat-brush/files/caveat-brush-latin-400-normal.woff2')

GRANO = "data:image/svg+xml;utf8," + "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"

# ------------------------------------------------------------------ ilustraciones (viewBox 1080x700)
def ilu_flor():
    petalos = ''.join(f'<ellipse cx="540" cy="215" rx="82" ry="175" transform="rotate({i*36} 540 380)" fill="url(#pt)" opacity=".92"/>' for i in range(10))
    chispas = ''.join(f'<path d="M{x} {y} l6 -20 l6 20 l20 6 l-20 6 l-6 20 l-6 -20 l-20 -6z" fill="#FFE9A8" opacity="{o}"/>' for x, y, o in ((130, 130, .9), (930, 90, .8), (990, 520, .7), (90, 540, .8), (860, 640, .6)))
    return f"""<svg viewBox="0 0 1080 700" width="1080" height="700"><defs>
<radialGradient id="pt" cx="50%" cy="85%" r="90%"><stop offset="0" stop-color="#FFE3C4"/><stop offset="1" stop-color="#FFF6EA"/></radialGradient>
<radialGradient id="ce" cx="40%" cy="35%" r="80%"><stop offset="0" stop-color="#FFD66B"/><stop offset="1" stop-color="#F29A2E"/></radialGradient></defs>
<circle cx="540" cy="380" r="330" fill="#fff" opacity=".10"/><circle cx="540" cy="380" r="250" fill="#fff" opacity=".10"/>
{petalos}<circle cx="540" cy="380" r="84" fill="url(#ce)"/>
<path d="M540 428 C 478 386 484 340 516 340 C 530 340 540 350 540 358 C 540 350 550 340 564 340 C 596 340 602 386 540 428z" fill="#E8471F"/>{chispas}</svg>"""

def ilu_piedra():
    estrellas = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFF3C9" opacity="{o}"/>' for x, y, r, o in ((90,70,4,.9),(210,200,3,.7),(330,60,3,.8),(780,90,4,.9),(930,210,3,.7),(980,60,3,.8),(150,330,3,.6),(960,360,3,.6),(430,150,2.5,.7),(660,40,2.5,.7),(60,470,3,.5),(1020,480,3,.5)))
    return f"""<svg viewBox="0 0 1080 700" width="1080" height="700"><defs>
<radialGradient id="ha" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
<radialGradient id="st" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#F7EBD9"/><stop offset="1" stop-color="#C2A988"/></radialGradient>
<linearGradient id="al" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F0FB"/><stop offset="1" stop-color="#BDB6E0"/></linearGradient></defs>
{estrellas}<path d="M860 90 a95 95 0 1 0 60 150 a78 78 0 1 1 -60 -150z" fill="#FFE9A8"/>
<circle cx="540" cy="330" r="320" fill="url(#ha)"/>
<path d="M120 560 C 100 500, 140 440, 230 432 C 360 420, 720 420, 850 432 C 940 440, 980 500, 960 560 C 980 620, 940 668, 850 676 C 720 688, 360 688, 230 676 C 140 668, 100 620, 120 560 Z" fill="url(#al)" stroke="#9D96C9" stroke-width="6"/>
<path d="M200 470 C 330 452, 750 452, 880 470" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/>
<path d="M140 560 C 190 572, 230 572, 270 560 M810 560 C 850 572, 890 572, 940 560" stroke="#9D96C9" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>
<ellipse cx="540" cy="450" rx="190" ry="30" fill="#6E67A8" opacity=".45"/>
<ellipse cx="540" cy="350" rx="185" ry="118" fill="url(#st)" transform="rotate(-4 540 350)"/>
<ellipse cx="490" cy="308" rx="62" ry="28" fill="#fff" opacity=".42" transform="rotate(-20 490 308)"/></svg>"""

def ilu_corazon():
    return """<svg viewBox="0 0 1080 700" width="1080" height="700"><defs>
<linearGradient id="co" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A6B"/><stop offset="1" stop-color="#D2381A"/></linearGradient></defs>
<circle cx="540" cy="350" r="320" fill="#fff" opacity=".12"/><circle cx="540" cy="350" r="240" fill="#fff" opacity=".12"/>
<path d="M540 640 C 150 400 190 120 360 120 C 450 120 520 175 540 235 C 560 175 630 120 720 120 C 890 120 930 400 540 640z" fill="url(#co)"/>
<path d="M300 200 C 330 150 395 140 430 165" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none" opacity=".45"/>
<path d="M70 390 H 330 L 390 270 L 470 500 L 550 330 L 610 420 H 1010" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<g fill="#FFE9A8"><path d="M170 150 l7 -22 l7 22 l22 7 l-22 7 l-7 22 l-7 -22 l-22 -7z"/><path d="M900 560 l6 -18 l6 18 l18 6 l-18 6 l-6 18 l-6 -18 l-18 -6z"/><path d="M930 130 l6 -18 l6 18 l18 6 l-18 6 l-6 18 l-6 -18 l-18 -6z"/></g></svg>"""

def ilu_billete():
    lineas = ''.join(f'<line x1="{250}" y1="{y}" x2="{830}" y2="{y}" stroke="#2E6B4D" stroke-width="3" opacity=".28"/>' for y in range(300, 420, 16))
    return f"""<svg viewBox="0 0 1080 700" width="1080" height="700"><defs>
<linearGradient id="bi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D4E9CF"/><stop offset="1" stop-color="#8FC298"/></linearGradient></defs>
<circle cx="540" cy="350" r="320" fill="#fff" opacity=".08"/>
<g transform="rotate(-8 540 360)"><rect x="150" y="190" width="780" height="360" rx="30" fill="#1D4A36" opacity=".35" transform="translate(14 18)"/>
<rect x="150" y="190" width="780" height="360" rx="30" fill="url(#bi)" stroke="#2E6B4D" stroke-width="8"/>
<rect x="182" y="222" width="716" height="296" rx="18" fill="none" stroke="#2E6B4D" stroke-width="4" opacity=".7"/>
<ellipse cx="540" cy="370" rx="108" ry="128" fill="#B7D9B4" stroke="#2E6B4D" stroke-width="5"/>
<circle cx="540" cy="335" r="42" fill="#2E6B4D" opacity=".55"/><path d="M455 440 C 470 395 610 395 625 440 L 625 490 L 455 490z" fill="#2E6B4D" opacity=".55"/>
{lineas}<text x="215" y="285" font-family="Jost" font-weight="700" font-size="62" fill="#2E6B4D">1</text><text x="820" y="500" font-family="Jost" font-weight="700" font-size="62" fill="#2E6B4D">1</text>
<circle cx="250" cy="480" r="30" fill="none" stroke="#2E6B4D" stroke-width="5"/><circle cx="830" cy="262" r="30" fill="none" stroke="#2E6B4D" stroke-width="5"/></g>
<g transform="rotate(7 760 520)"><rect x="640" y="440" width="270" height="250" fill="#FFE27A" transform="translate(8 10)" opacity=".35"/><rect x="640" y="440" width="270" height="250" fill="#FFE27A"/>
<rect x="640" y="440" width="270" height="34" fill="#F5CF50"/>
<text x="775" y="540" text-anchor="middle" font-family="Brush" font-size="46" fill="#3A2B12">GRACIAS</text><text x="775" y="590" text-anchor="middle" font-family="Brush" font-size="46" fill="#3A2B12">POR TODO</text><text x="775" y="640" text-anchor="middle" font-family="Brush" font-size="46" fill="#3A2B12">EL DINERO</text></g></svg>"""

# ------------------------------------------------------------------ mundos de color por día
M = {
 1: dict(bg='linear-gradient(160deg,#E8471F 0%,#F26B2A 48%,#F4A640 100%)', paso='linear-gradient(170deg,#D93B17,#F26B2A 65%,#F29A3A)', tinta='#FFF6EA', acento='#FFE08A', num='#C5360F', ilu=ilu_flor),
 2: dict(bg='linear-gradient(170deg,#1B2142 0%,#2F3563 55%,#4B4F86 100%)', paso='linear-gradient(175deg,#191E3C,#2C3260 70%,#3E4378)', tinta='#F6F0E4', acento='#FFD98A', num='#2C3260', ilu=ilu_piedra),
 4: dict(bg='linear-gradient(160deg,#2E6168 0%,#3F7F86 50%,#6BB0A8 100%)', paso='linear-gradient(170deg,#285A60,#3F7F86 70%,#58A19B)', tinta='#FFFBF3', acento='#FFD3C2', num='#2E6168', ilu=ilu_corazon),
 5: dict(bg='linear-gradient(160deg,#1F4D3A 0%,#2E6B4D 50%,#5A9C6E 100%)', paso='linear-gradient(170deg,#1B4533,#2E6B4D 70%,#4D8C61)', tinta='#FBF7EA', acento='#FFE27A', num='#1F4D3A', ilu=ilu_billete),
}

def enc(m, n, total, claro=True):
    return f'<div style="position:absolute;left:64px;right:64px;top:58px;display:flex;justify-content:space-between;align-items:center"><span style="font-family:Kaushan;font-size:38px;color:{m["tinta"]}">El poder de la <span style="color:{m["acento"]}">Gratitud</span></span><span style="font-size:22px;color:{m["tinta"]};opacity:.8;letter-spacing:.04em">{n}/{total}</span></div>'
def pie(m, extra=''):
    return f'<div style="position:absolute;left:64px;right:64px;bottom:48px;display:flex;justify-content:space-between;align-items:center;color:{m["tinta"]};font-size:23px"><span style="opacity:.85">@soyjohannarodriguez · Cuarta edición 2026</span>{extra}</div>'
def pagina(m, fondo, cuerpo):
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}html{{height:1350px;overflow:hidden}}body{{width:1080px;height:1350px;position:relative;overflow:hidden;background:{fondo}}} .g{{position:absolute;inset:0;background:url("{GRANO}");opacity:.16;mix-blend-mode:multiply;pointer-events:none}}</style><div style="position:absolute;inset:0;overflow:hidden">{cuerpo}</div><div class="g"></div>'

def portada(d, m, total):
    return pagina(m, m['bg'], f"""
 <div style="position:absolute;right:30px;top:96px;font-family:Jost;font-weight:700;font-size:470px;line-height:1;color:{m['tinta']};opacity:.08;letter-spacing:-.04em">{d['n']:02d}</div>
 {enc(m, 1, total)}
 <div style="position:absolute;left:64px;top:168px;right:64px">
  <span class="pill" style="background:{m['tinta']};color:{m['num']};font-size:30px;padding:10px 28px">Día {d['n']}</span>
  <h1 style="font-size:152px;line-height:.93;margin-top:30px;color:{m['tinta']};text-wrap:balance;letter-spacing:-.03em">{C.esc(d['titulo'])}</h1></div>
 <div style="position:absolute;left:0;right:0;bottom:112px">{m['ilu']()}</div>
 {pie(m, f'<span class="pill" style="background:rgba(255,255,255,.18);color:{m["tinta"]};font-size:24px;padding:8px 22px">Desliza →</span>')}""")

def fondo_ilu(m): return f'<div style="position:absolute;left:-60px;right:-60px;bottom:-120px;opacity:.10;transform:scale(1.15)">{m["ilu"]()}</div>'

def pasos_slides(d, m, ini, total):
    ps = d['instrucciones']; grupos, cur, n = [], [], 0
    for k, p in enumerate(ps):
        L = len(p)
        if cur and n + L > 540: grupos.append(cur); cur, n = [], 0
        cur.append((k + 1, p)); n += L
    grupos.append(cur)
    out = []
    for gi, g in enumerate(grupos):
        filas = ''.join(f'<div style="display:flex;gap:30px;margin-top:{0 if i == 0 else 34}px"><span class="num" style="width:70px;height:70px;font-size:34px;background:{m["tinta"]};color:{m["num"]};margin-top:4px">{k}</span><div class="t" style="font-size:{(lambda t: 50 if t < 300 else 46 if t < 450 else 42 if t < 600 else 38)(sum(len(x[1]) for x in g))}px;line-height:1.36;color:{m["tinta"]}">{C.md(p)}</div></div>' for i, (k, p) in enumerate(g))
        out.append(pagina(m, m['paso'], f"""{fondo_ilu(m)}{enc(m, ini + gi, total)}
 <div style="position:absolute;left:64px;right:64px;top:150px"><span class="pill" style="background:{m['acento']};color:#2a1a08;font-size:26px;padding:8px 24px">Día {d['n']}</span> <span class="disp" style="font-size:46px;margin-left:14px;color:{m['tinta']}">{C.esc(d['titulo'])}</span></div>
 <div style="position:absolute;left:64px;right:64px;top:290px">{filas}</div>{pie(m)}
 <style>.t strong{{color:{m['acento']};font-weight:700}}</style>"""))
    return out

def prep_slide(d, m, i, total):
    return pagina(m, m['paso'], f"""{fondo_ilu(m)}{enc(m, i, total)}
 <div style="position:absolute;left:64px;right:64px;top:200px"><span class="pill" style="background:{m['acento']};color:#2a1a08;font-size:26px;padding:8px 24px">Para esta noche</span>
 <p class="disp" style="font-size:62px;line-height:1.12;margin-top:34px;color:{m['tinta']}">{C.esc(d['preparacion'].split('(')[0].strip())}</p>
 <p style="font-size:36px;line-height:1.45;margin-top:36px;color:{m['tinta']};opacity:.92">{C.esc('(' + d['preparacion'].split('(',1)[1]) if '(' in d['preparacion'] else ''}</p></div>{pie(m)}""")

def frase_slide(d, m, i, total, estilo):
    if estilo == 'poster':
        cuerpo = f"""<div style="position:absolute;left:50%;top:560px;transform:translateX(-50%) scale(1.5);opacity:.16">{ilu_corazon()}</div>{enc(m, i, total)}
 <div style="position:absolute;left:70px;right:70px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;text-align:center"><p style="font-family:Kaushan;font-size:128px;line-height:1.12;color:{m['tinta']};text-shadow:0 6px 30px rgba(0,0,0,.18)">{C.esc(d['frase']).replace('viv@','viv<span style="font-family:Jost;font-weight:500;color:'+m['acento']+'">@</span>')}</p>
 <p style="font-size:30px;margin-top:50px;color:{m['tinta']};opacity:.9">Escríbela y colócala donde puedas verla hoy.</p></div>{pie(m)}"""
        return pagina(m, m['bg'], cuerpo)
    return pagina(m, m['bg'], f"""{enc(m, i, total)}
 <div style="position:absolute;left:50%;top:50%;width:760px;height:760px;transform:translate(-50%,-50%) rotate(-4deg);background:#FFE27A;box-shadow:0 40px 70px -20px rgba(0,0,0,.45);padding:96px 56px 56px;text-align:center;display:flex;align-items:center;justify-content:center">
 <div style="position:absolute;left:0;right:0;top:0;height:74px;background:#F5CF50"></div>
 <p style="font-family:Brush;font-size:92px;line-height:1.08;color:#3A2B12">{C.esc(d['frase']).upper().rstrip('.')}.</p></div>
 <p style="position:absolute;left:0;right:0;bottom:130px;text-align:center;font-size:30px;color:{m['tinta']};opacity:.92">Escríbelo en un Post-it y pégalo a tu billete</p>{pie(m)}""")

def carrusel(d):
    m = M[d['n']]; slides = []
    extra = []
    if d.get('preparacion'): extra.append('prep')
    cuerpo = pasos_slides(d, m, 2 + len(extra), 99)
    if d.get('frase') and d['n'] in (4, 5): extra.append('frase')
    total = 1 + len(extra) + len(cuerpo)
    cuerpo = pasos_slides(d, m, 2 + (1 if d.get('preparacion') else 0), total)
    out = [portada(d, m, total)]; i = 2
    if d.get('preparacion'): out.append(prep_slide(d, m, i, total)); i += 1
    out += cuerpo; i += len(cuerpo)
    if d.get('frase') and d['n'] in (4, 5): out.append(frase_slide(d, m, i, total, 'poster' if d['n'] == 4 else 'postit'))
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
