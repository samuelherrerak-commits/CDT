# Reto de la Gratitud 2026 — material

- `reto.json`: contenido del reto (28 días). Es la fuente: textos transcritos de las láminas de Johanna, audios por día y lo que falta (`estado`, `falta`).
- `construir.py`: ya no genera material (el diseño de tarjetas blancas se descartó). Queda como biblioteca: `propuesta/editorial.py` reutiliza su CSS y su conversión de texto. `render.mjs` convierte HTML a PNG/PDF.
- `propuesta/editorial.py`: genera los carruseles de cada día con contenido (82 láminas, 21 días).
- `empaquetar.py`: convierte láminas (WebP) y audios (AAC mono 32 kbps) a `public/retos/gratitud-2026/` con **nombres aleatorios** y escribe `medios.json`. Los nombres se conservan entre ejecuciones.
- `medios.json`: qué láminas y audios van en cada día (con su texto alternativo). Lo lee `supabase/generar-seed.py`.

## Cómo regenerar todo tras un cambio en `reto.json`
```
python3 material/gratitud/propuesta/editorial.py /ruta/temporal/ed          # láminas PNG + alts.json
python3 material/gratitud/empaquetar.py /ruta/temporal/ed /ruta/de/los/audios/originales
python3 supabase/generar-seed.py                                              # seed.sql
```
La tercera línea regenera la base; en un proyecto que ya tiene el reto cargado, ejecuta solo el `update` de `medios` y `pasos` del día afectado (el seed borra y vuelve a crear el reto).

## Lo que falta de Johanna
Láminas de los días 9 a 12, 19, 27 y 28 (sin contenido), y los ejercicios de los días 15, 18, 22, 25 y 26 (solo hay texto de apoyo). Al completarlos en `reto.json` y regenerar, aparecen solos. Los 2 audios del día 19 están convertidos, pero no se publican porque el día no tiene actividad.

**Los audios están asignados al día por su fecha de envío en el chat, sin escucharlos.** Johanna debe confirmar que cada uno corresponde al día donde aparece.

## Sobre la privacidad del material
Las láminas y audios se sirven como archivos estáticos con nombres aleatorios y solo se enlazan desde la base de datos a quien ya le toca el día. Eso evita que se encuentren por casualidad, pero **no es una protección fuerte**: quien tenga la dirección exacta puede abrirla. Para un contenido de pago conviene pasarlos a Supabase Storage con enlaces firmados.

## Diseño editorial (`propuesta/editorial.py`)
Carruseles de 1080×1350: portada con ilustración y láminas de pasos. Colores planos, sin degradados.
- Ilustraciones en `ilustraciones/`: **Open Doodles** de Pablo Stanley (opendoodles.com), publicadas como dominio público (CC0). Se recolorean con la paleta de MTH. Conviene confirmar la licencia en su sitio antes de vender.
- Las fuentes de acento (IBM Plex Mono y Caveat Brush) se cargan desde `@fontsource`; instalarlas como dependencia antes de regenerar.

## La actividad del día a pantalla completa
Cada día se abre como una presentación: portada, mensaje, material (láminas y audios) y **un paso por pantalla**, con el color y el dibujo de ese día (los mismos de las láminas). Está en `src/classroom/Jugador.jsx`.
- **`temas.json`** guarda el color, el dibujo y la etiqueta de cada día. `supabase/generar-seed.py` lo lleva a la columna `actividades.tema` (migración `20261230000006_tema_actividad.sql`).
- Colores: `naranja`, `indigo`, `azul` (verde azulado), `amarillo` y `verde`. Los dibujos son los de `src/classroom/doodles/` (Open Doodles, recoloreados al cargar).
- Un día sin `tema` toma el color y el dibujo por su número, así que un día nuevo nunca sale vacío.
- Desde el constructor del panel se cambian el color, el dibujo y la etiqueta de cada día, y **Vista previa del día** lo muestra tal como lo ve la persona, sin guardar nada.
