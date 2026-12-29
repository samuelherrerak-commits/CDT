# Maqueta del portal MTH

`portal-mth.html` es un solo archivo (fuentes, logo y reto incrustados): se abre con doble clic, sin servidor.
Arriba hay una barra para cambiar de **vista** (alumno o profesor), de **pantalla** y de **dispositivo** (teléfono o computador).
Cada pantalla tiene su enlace directo: `portal-mth.html#reto`, `#hoy`, `#p_constructor,tel`…

El reto de ejemplo es el **Reto de la Gratitud 2026**. Sus datos están en `reto-gratitud.json`, que será la base para cargarlo en la plataforma real.

- Se armó con los textos de la profesora en el chat del grupo. Los días sin detalle quedan como "Sin actividad" para completarlos.
- Las etapas, el orden de los días y los números de ejemplo (participantes, porcentajes) son una propuesta para ajustar.
- Las imágenes y los audios del chat no estaban en el archivo: aparecen como espacios reservados.

Para regenerar el HTML después de editar `fuente/portal.html` o `reto-gratitud.json`: `python3 maqueta/construir.py` (necesita `npm ci` hecho, por las fuentes).
