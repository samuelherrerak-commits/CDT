# Reto de la Gratitud 2026 — material

- `reto.json`: contenido del reto (28 días). Es la fuente: textos transcritos de las láminas de Johanna, audios por día y lo que falta (`estado`, `falta`).
- `construir.py` + `render.mjs`: generan las láminas (PNG) y el cuaderno (PDF) con el estilo del Centro MTH. Uso: `python3 material/gratitud/construir.py` (necesita Playwright y las fuentes de `node_modules`).
- `salida/`: láminas y cuaderno ya generados. Solo se publican los días que tienen ejercicio.
- Los audios (31, ~24 MB) no están en el repositorio: van a Supabase Storage. Se convierten a AAC mono 48 kbps para que suenen en iPhone.

Pendiente de Johanna: láminas de los días 9 a 12, 15, 18, 19, 25 y 26, y los días 27 y 28. Al agregarlas a `reto.json` y volver a ejecutar `construir.py`, aparecen solas.

## Diseño editorial (`propuesta/editorial.py`)
Carruseles de 1080×1350: portada con ilustración y láminas de pasos. Colores planos, sin degradados.
- Ilustraciones en `ilustraciones/`: **Open Doodles** de Pablo Stanley (opendoodles.com), publicadas como dominio público (CC0). Se recolorean con la paleta de MTH. Conviene confirmar la licencia en su sitio antes de vender.
- Las fuentes de acento (IBM Plex Mono y Caveat Brush) se cargan desde `@fontsource`; instalarlas como dependencia antes de regenerar.
