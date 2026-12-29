#!/usr/bin/env python3
"""Arma maqueta/portal-mth.html: un solo archivo que se abre sin servidor (fuentes, logo y reto incrustados)."""
import base64, json, pathlib
aqui = pathlib.Path(__file__).parent
raiz = aqui.parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
html = (aqui / 'fuente' / 'portal.html').read_text(encoding='utf8')
reto = json.dumps(json.loads((aqui / 'reto-gratitud.json').read_text(encoding='utf8')), ensure_ascii=False)
html = (html.replace('__JOST__', b64(raiz / 'node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2'))
            .replace('__INTER__', b64(raiz / 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
            .replace('__LOGO__', b64(raiz / 'public/logo-mth.png'))
            .replace('__RETO__', reto.replace('</', '<\\/')))
(aqui / 'portal-mth.html').write_text(html, encoding='utf8')
print('listo:', aqui / 'portal-mth.html', f'{len(html)//1024} KB')

# Propuestas de landing (3 diseños) -> maqueta/landing-mth.html
land = (aqui / 'fuente' / 'landing.html').read_text(encoding='utf8')
land = (land.replace('__JOST__', b64(raiz / 'node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2'))
            .replace('__INTER__', b64(raiz / 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
            .replace('__LOGO__', b64(raiz / 'public/logo-mth.png')))
(aqui / 'landing-mth.html').write_text(land, encoding='utf8')
print('listo:', aqui / 'landing-mth.html', f'{len(land)//1024} KB')
