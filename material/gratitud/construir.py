#!/usr/bin/env python3
"""Genera el material del Reto de la Gratitud con el estilo de la página (Aula amable):
láminas PNG (una por día) y el cuaderno en PDF. Lee reto.json. Uso: python3 material/gratitud/construir.py [salida]"""
import html, json, re, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
SALIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI / 'salida'
FUENTES = RAIZ / 'node_modules/@fontsource-variable'
LOGO = (RAIZ / 'public/logo-mth.png').as_uri()
D = json.loads((AQUI / 'reto.json').read_text(encoding='utf8'))
ETAPA = {e['orden'] if 'orden' in e else i + 1: e for i, e in enumerate(D['etapas'])}
COLOR = {1: ('#E8471F', '#C5360F', '#F6E2D7'), 2: ('#3F7F86', '#2E6168', '#DCEBEC'), 3: ('#5F6B8A', '#465170', '#E4E7EF')}

CSS_FUENTES = ''.join(
    f"@font-face{{font-family:'{fam}';src:url('{(FUENTES / carpeta / 'files' / f'{arch}-{sub}-wght-normal.woff2').as_uri()}') format('woff2');font-weight:100 900;unicode-range:{ur}}}"
    for fam, carpeta, arch in (('Jost', 'jost', 'jost'), ('Inter', 'inter', 'inter'))
    for sub, ur in (('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
                    ('latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF')))

BASE = CSS_FUENTES + """
:root{--brand:#E8471F;--deep:#C5360F;--tint:#F6E2D7;--paper:#FBF8F2;--ink:#1A1A1A;--z600:#5b564c;--z200:#EFE8DB;--z100:#F6F1E8}
*{box-sizing:border-box;margin:0}
body{font-family:Inter,system-ui,sans-serif;color:var(--ink);background:var(--paper);-webkit-font-smoothing:antialiased;line-height:1.5}
h1,h2,h3,.disp{font-family:Jost,sans-serif;font-weight:500;letter-spacing:-.02em;line-height:1.04}
strong{font-weight:650}
.manchas{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.manchas i{position:absolute;border-radius:50%}
.manchas i:nth-child(1){width:900px;height:900px;left:-380px;top:-330px;background:radial-gradient(closest-side,#F6E2D7,transparent)}
.manchas i:nth-child(2){width:760px;height:760px;right:-340px;top:12%;background:radial-gradient(closest-side,#F3E3BD,transparent)}
.manchas i:nth-child(3){width:820px;height:820px;left:-300px;bottom:-380px;background:radial-gradient(closest-side,#CFE2E3,transparent)}
.tarjeta{background:#fff;border-radius:34px;box-shadow:0 1px 2px rgba(26,26,26,.05),0 18px 40px -22px rgba(26,26,26,.22)}
.sm{background:#fff;border-radius:22px;box-shadow:0 0 0 1px rgba(26,26,26,.07)}
.pill{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:8px 20px;font-weight:650}
.num{flex:none;display:grid;place-items:center;border-radius:50%;font-weight:700}
.sub{list-style:none;margin-top:10px}.sub li{position:relative;padding-left:22px;margin-top:6px}.sub li:before{content:'';position:absolute;left:4px;top:.62em;width:7px;height:7px;border-radius:50%;background:#E8471F}
"""

def esc(t): return html.escape(t, quote=False)
def md(t):
    """**negrita**, saltos de línea y viñetas ("- ")."""
    partes, lista = [], []
    for ln in t.split('\n'):
        if ln.startswith('- '): lista.append(ln[2:]); continue
        if lista: partes.append('<ul class="sub">' + ''.join(f'<li>{b(x)}</li>' for x in lista) + '</ul>'); lista = []
        partes.append(b(ln))
    if lista: partes.append('<ul class="sub">' + ''.join(f'<li>{b(x)}</li>' for x in lista) + '</ul>')
    return re.sub(r'(?<!</ul>)<br>(?=<ul)', '', '<br>'.join(partes))
def b(t): return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', esc(t))
def publicable(d): return bool(d.get('instrucciones'))
def lleva_lista(d): return any(re.search(r'bendiciones|Bendiciones', i) for i in d.get('instrucciones', []))

# ---------------------------------------------------------------- lámina (PNG 1080 de ancho)
def lamina(d):
    c, deep, tint = COLOR[d['etapa']]
    pasos = ''.join(f'<li style="display:flex;gap:22px;margin-top:{0 if k == 0 else 22}px"><span class="num" style="width:46px;height:46px;background:{tint};color:{deep};font-size:23px;margin-top:2px">{k + 1}</span><div style="font-size:27.5px;line-height:1.46;color:#2a2a2a">{md(p)}</div></li>' for k, p in enumerate(d.get('instrucciones', [])))
    bloques = ''
    if d.get('intro'): bloques += f'<p style="font-size:28px;line-height:1.5;color:var(--z600);margin-top:26px;max-width:940px">{b(d["intro"])}</p>'
    if d.get('preparacion'): bloques += f'<div class="sm" style="margin-top:26px;padding:26px 30px;font-size:25px;line-height:1.5;color:var(--z600)"><strong style="color:{deep}">Para esta noche</strong><br>{b(d["preparacion"])}</div>'
    if d.get('reflexion'): bloques += f'<div class="tarjeta" style="margin-top:30px;padding:40px 44px"><p class="disp" style="font-size:36px;line-height:1.22;color:{deep}">{b(d["reflexion"])}</p></div>'
    if pasos: bloques += f'<div class="tarjeta" style="margin-top:30px;padding:42px 44px"><ol style="list-style:none;padding:0">{pasos}</ol></div>'
    if d.get('frase'): bloques += f'<div style="margin-top:28px;border-radius:30px;padding:36px 44px;background:linear-gradient(135deg,{c},{deep});color:#fff;text-align:center"><p class="disp" style="font-size:44px;line-height:1.1">{esc(d["frase"])}</p></div>'
    for x in d.get('extras', []): bloques += f'<div class="sm" style="margin-top:26px;padding:30px 34px"><p class="disp" style="font-size:30px;color:{deep}">{esc(x["titulo"])}</p><p style="font-size:25px;line-height:1.5;margin-top:12px;color:#2a2a2a">{md(x["texto"])}</p></div>'
    if d.get('nota'): bloques += f'<p style="margin-top:24px;font-size:23px;line-height:1.45;color:var(--z600)">{b(d["nota"])}</p>'
    if d.get('pregunta'):
        ops = ''.join(f'<span class="pill" style="background:#fff;box-shadow:0 0 0 1px rgba(26,26,26,.12);font-size:23px;font-weight:500">{esc(o)}</span>' for o in d.get('opciones', []))
        bloques += f'<div style="margin-top:28px;border-radius:28px;padding:30px 36px;background:{tint}"><p style="font-size:24px;font-weight:650;color:{deep}">Para reflexionar</p><p class="disp" style="font-size:32px;line-height:1.2;margin-top:8px">{esc(d["pregunta"])}</p><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:{18 if ops else 0}px">{ops}</div></div>'
    return f"""<!doctype html><meta charset="utf-8"><style>{BASE}
body{{width:1080px;min-height:1080px;position:relative}}.in{{position:relative;z-index:1;padding:64px 64px 52px}}</style>
<div class="manchas"><i></i><i></i><i></i></div>
<div class="in">
 <div style="display:flex;justify-content:space-between;align-items:center"><img src="{LOGO}" style="height:72px"><span style="font-size:23px;color:var(--z600)">El poder de la Gratitud</span></div>
 <div style="margin-top:34px"><span class="pill" style="background:{tint};color:{deep};font-size:25px">Día {d['n']}</span> <span style="margin-left:12px;font-size:22px;color:var(--z600)">{esc(ETAPA[d['etapa']]['titulo'])}</span></div>
 <h1 style="font-size:78px;margin-top:20px;max-width:940px;text-wrap:balance">{esc(d['titulo'])}</h1>
 {bloques}
 <div style="display:flex;justify-content:space-between;margin-top:40px;font-size:22px;color:var(--z600)"><span>@soyjohannarodriguez</span><span>Centro MTH · Medición y Talento Humano</span></div>
</div>"""

def portada_lamina():
    return f"""<!doctype html><meta charset="utf-8"><style>{BASE}
body{{width:1080px;height:1080px;position:relative;overflow:hidden}}</style><div class="manchas"><i></i><i></i><i></i></div>
<div style="position:relative;z-index:1;height:1080px;padding:72px;display:flex;flex-direction:column">
 <img src="{LOGO}" style="height:84px;align-self:flex-start">
 <div style="margin:auto 0"><span class="pill" style="background:#F6E2D7;color:#C5360F;font-size:26px">{D['duracion_dias']} días · {esc(D['coach'])}</span>
 <h1 style="font-size:150px;margin-top:26px;line-height:.98">El poder de la <em style="font-style:normal;color:#E8471F">Gratitud</em></h1>
 <p style="font-size:34px;color:var(--z600);margin-top:28px;max-width:800px;line-height:1.4">{esc(D['subtitulo'])}. Una práctica diaria, un día a la vez.</p></div>
 <div style="font-size:24px;color:var(--z600)">@soyjohannarodriguez · Centro MTH</div></div>"""

# ---------------------------------------------------------------- cuaderno (PDF A4)
def lineas(n, alto=11.5): return ''.join(f'<div style="border-bottom:.5mm solid #D9D0BE;height:{alto}mm"></div>' for _ in range(n))
def pagina_dia(d):
    c, deep, tint = COLOR[d['etapa']]
    pasos = ''.join(f'<li style="display:flex;gap:4.5mm;margin-top:3.6mm;break-inside:avoid"><span class="num" style="width:8mm;height:8mm;background:{tint};color:{deep};font-size:10pt;margin-top:.4mm">{k + 1}</span><div style="font-size:10.8pt;line-height:1.5">{md(p)}</div></li>' for k, p in enumerate(d.get('instrucciones', [])))
    h = f'<section style="break-before:page"><div style="display:flex;justify-content:space-between;align-items:center"><span class="pill" style="background:{tint};color:{deep};font-size:10pt;padding:2mm 5mm">Día {d["n"]}</span><span style="font-size:9pt;color:var(--z600)">{esc(ETAPA[d["etapa"]]["titulo"])}</span></div><h2 style="font-size:30pt;margin-top:5mm">{esc(d["titulo"])}</h2>'
    if d.get('intro'): h += f'<p style="font-size:11pt;color:var(--z600);margin-top:4mm">{b(d["intro"])}</p>'
    if d.get('preparacion'): h += f'<div class="sm" style="margin-top:5mm;padding:4mm 5mm;font-size:10pt;color:var(--z600)"><strong style="color:{deep}">Para esta noche. </strong>{b(d["preparacion"])}</div>'
    if d.get('reflexion'): h += f'<p class="disp" style="font-size:16pt;line-height:1.25;color:{deep};margin-top:6mm">{b(d["reflexion"])}</p>'
    if pasos: h += f'<ol style="list-style:none;padding:0;margin-top:3mm">{pasos}</ol>'
    if d.get('frase'): h += f'<div style="margin-top:6mm;border-radius:5mm;padding:6mm;background:linear-gradient(135deg,{c},{deep});color:#fff;text-align:center"><p class="disp" style="font-size:17pt">{esc(d["frase"])}</p></div>'
    for x in d.get('extras', []): h += f'<div class="sm" style="margin-top:6mm;padding:5mm;break-inside:avoid"><p class="disp" style="font-size:13pt;color:{deep}">{esc(x["titulo"])}</p><p style="font-size:10pt;line-height:1.5;margin-top:2mm">{md(x["texto"])}</p></div>'
    if d.get('nota'): h += f'<p style="margin-top:4mm;font-size:9.5pt;color:var(--z600)">{b(d["nota"])}</p>'
    if lleva_lista(d):
        h += f'<p class="disp" style="font-size:13pt;margin-top:7mm;color:{deep}">Mis 10 bendiciones de hoy</p><div style="margin-top:1mm;break-inside:avoid">' + ''.join(f'<div style="display:flex;gap:3mm;align-items:flex-end;border-bottom:.5mm solid #D9D0BE;height:8.6mm;font-size:9pt;color:#9a927f"><span style="width:6mm">{i}</span></div>' for i in range(1, 11)) + '</div>'
    if d.get('pregunta'): h += f'<p class="disp" style="font-size:13pt;margin-top:7mm;color:{deep}">{esc(d["pregunta"])}</p><div>{lineas(3, 9)}</div>'
    h += f'<p class="disp" style="font-size:13pt;margin-top:7mm;color:{deep}">Lo mejor que me pasó hoy (Piedra Mágica)</p><div>{lineas(2, 9)}</div></section>'
    return h

def cuaderno():
    dias = [d for d in D['dias'] if publicable(d)]
    d1 = next(d for d in D['dias'] if d['n'] == 1); d2 = next(d for d in D['dias'] if d['n'] == 2)
    portada = f"""<section style="height:250mm;position:relative;display:flex;flex-direction:column"><img src="{LOGO}" style="height:20mm;align-self:flex-start">
 <div style="margin:auto 0"><span class="pill" style="background:#F6E2D7;color:#C5360F;font-size:11pt">{D['duracion_dias']} días · {esc(D['coach'])}</span>
 <h1 style="font-size:58pt;margin-top:8mm;line-height:.98">Cuaderno del reto<br>El poder de la <em style="font-style:normal;color:#E8471F">Gratitud</em></h1>
 <p style="font-size:15pt;color:var(--z600);margin-top:8mm;max-width:130mm">{esc(D['subtitulo'])}. Una práctica diaria, un día a la vez.</p></div>
 <p style="font-size:10pt;color:var(--z600)">@soyjohannarodriguez · Centro MTH · Medición y Talento Humano</p></section>"""
    pasos = lambda d: ''.join(f'<li style="display:flex;gap:4mm;margin-top:3mm"><span class="num" style="width:7mm;height:7mm;background:#F6E2D7;color:#C5360F;font-size:9pt">{k + 1}</span><div style="font-size:10.5pt;line-height:1.5">{md(p)}</div></li>' for k, p in enumerate(d.get('instrucciones', [])))
    bienvenida = f"""<section style="break-before:page"><h2 style="font-size:30pt">Bienvenid@</h2><p style="font-size:12pt;line-height:1.6;margin-top:6mm;color:#2a2a2a">{b(D['bienvenida'])}</p>
 <div class="tarjeta" style="margin-top:9mm;padding:7mm"><p class="disp" style="font-size:16pt;color:#C5360F">Cada mañana: tus 10 bendiciones</p><ol style="list-style:none;padding:0">{pasos(d1)}</ol></div>
 <div class="tarjeta" style="margin-top:7mm;padding:7mm"><p class="disp" style="font-size:16pt;color:#C5360F">Cada noche: la Piedra Mágica</p><ol style="list-style:none;padding:0">{pasos(d2)}</ol></div></section>"""
    cierre = """<section style="break-before:page;height:250mm;display:flex;flex-direction:column;justify-content:center;text-align:center"><h2 style="font-size:44pt">Gracias, gracias, <em style="font-style:normal;color:#E8471F">gracias</em></h2><p style="font-size:13pt;color:var(--z600);margin-top:8mm">Que la gratitud te acompañe más allá de estos 28 días.</p></section>"""
    cuerpo = portada + bienvenida + ''.join(pagina_dia(d) for d in dias) + cierre
    return f'<!doctype html><meta charset="utf-8"><style>{BASE}@page{{size:A4;margin:18mm 18mm 20mm;background:#FBF8F2}}html{{background:#FBF8F2}}body{{background:#FBF8F2;print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style>{cuerpo}'

# ---------------------------------------------------------------- salida
def main():
    (SALIDA / 'html').mkdir(parents=True, exist_ok=True); (SALIDA / 'laminas').mkdir(exist_ok=True)
    trabajos = []
    def guardar(nombre, contenido, destino, tipo):
        p = SALIDA / 'html' / f'{nombre}.html'; p.write_text(contenido, encoding='utf8')
        trabajos.append({'html': p.as_uri(), 'out': str(destino), 'tipo': tipo})
    guardar('portada', portada_lamina(), SALIDA / 'laminas/00-portada.png', 'png')
    for d in D['dias']:
        if not publicable(d): continue
        guardar(f"dia-{d['n']:02d}", lamina(d), SALIDA / f"laminas/dia-{d['n']:02d}.png", 'png')
    guardar('cuaderno', cuaderno(), SALIDA / 'cuaderno-reto-gratitud.pdf', 'pdf')
    (SALIDA / 'trabajos.json').write_text(json.dumps(trabajos), encoding='utf8')
    subprocess.run(['node', str(AQUI / 'render.mjs'), str(SALIDA / 'trabajos.json')], check=True, cwd=RAIZ)
if __name__ == '__main__': main()
