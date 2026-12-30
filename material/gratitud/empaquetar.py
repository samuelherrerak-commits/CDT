#!/usr/bin/env python3
"""Convierte láminas y audios del Reto de la Gratitud en archivos web y escribe medios.json.
Uso: python3 material/gratitud/empaquetar.py <carpeta con png/ y alts.json> <carpeta con los audios originales del chat>
- Láminas: WebP 1080x1350. Audios: AAC mono 32 kbps (suena en iPhone).
- Los nombres son aleatorios y se conservan entre ejecuciones (medios.json es la fuente): la URL es lo que protege el
  contenido, porque solo se entrega desde la base de datos a quien ya le toca ese día."""
import json, secrets, subprocess, sys
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent.parent
SALIDA = RAIZ / 'public' / 'retos' / 'gratitud-2026'
MANIFIESTO = Path(__file__).resolve().parent / 'medios.json'
ed, audios = Path(sys.argv[1]), Path(sys.argv[2])
D = json.loads((Path(__file__).resolve().parent / 'reto.json').read_text(encoding='utf8'))
alts = json.loads((ed / 'alts.json').read_text(encoding='utf8'))
previo = json.loads(MANIFIESTO.read_text(encoding='utf8')) if MANIFIESTO.exists() else {}
nombres = {m['clave']: m['archivo'] for dia in previo.values() for m in dia}
SALIDA.mkdir(parents=True, exist_ok=True)
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
fecha = lambda iso: f"{int(iso[8:10])} de {MESES[int(iso[5:7]) - 1]}"

out, usados = {}, set()
dias_img = sorted({int(k.split('-')[0]) for k in alts})
for n in dias_img:
    ks = sorted(int(k.split('-')[1]) for k in alts if int(k.split('-')[0]) == n)
    lista = []
    for k in ks:
        clave = f'img-{n}-{k}'; arch = nombres.get(clave) or f'{secrets.token_hex(10)}.webp'
        im = Image.open(ed / 'png' / f'dia-{n:02d}-{k}.png').convert('RGB'); assert im.size == (1080, 1350)
        im.save(SALIDA / arch, 'WEBP', quality=82, method=6)
        lista.append({'clave': clave, 'tipo': 'imagen', 'titulo': f'Día {n} · lámina {k} de {len(ks)}', 'archivo': arch, 'url': f'/retos/gratitud-2026/{arch}', 'alt': alts[f'{n}-{k}']})
        usados.add(arch)
    out[n] = lista
cuenta = {}
for a in D['audios']:
    dia = a['dia'] or 1                       # los 3 audios de bienvenida abren el día 1
    cuenta[dia] = cuenta.get(dia, 0) + 1
    clave = f"aud-{a['id']}"; arch = nombres.get(clave) or f'{secrets.token_hex(10)}.m4a'
    destino = SALIDA / arch
    if not destino.exists():
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(audios / a['archivo']), '-vn', '-ac', '1', '-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', str(destino)], check=True)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(destino)]))
    out.setdefault(dia, []).append({'clave': clave, 'tipo': 'audio', 'titulo': f"Audio de Johanna · {fecha(a['fecha'])}", 'archivo': arch, 'url': f'/retos/gratitud-2026/{arch}', 'segundos': round(dur)})
    usados.add(arch)
for f in SALIDA.iterdir():
    if f.name not in usados: f.unlink()          # nada huérfano
MANIFIESTO.write_text(json.dumps({str(k): v for k, v in sorted(out.items())}, ensure_ascii=False, indent=1), encoding='utf8')
tot = sum(f.stat().st_size for f in SALIDA.iterdir())
print(f"{sum(1 for d in out.values() for m in d if m['tipo'] == 'imagen')} láminas, {sum(1 for d in out.values() for m in d if m['tipo'] == 'audio')} audios, {tot/1e6:.1f} MB en public/retos/gratitud-2026")
