# Maqueta del portal MTH

`portal-mth.html` es un solo archivo (fuentes, logo y reto incrustados): se abre con doble clic, sin servidor.
Arriba hay una barra para cambiar de **vista** (alumno o profesor), de **pantalla** y de **dispositivo** (teléfono o computador).
Cada pantalla tiene su enlace directo: `portal-mth.html#reto`, `#hoy`, `#p_constructor,tel`…

El reto de ejemplo es el **Reto de la Gratitud 2026**. Sus datos están en `reto-gratitud.json`, que será la base para cargarlo en la plataforma real.

- Se armó con los textos de la profesora en el chat del grupo. Los días sin detalle quedan como "Sin actividad" para completarlos.
- Las etapas, el orden de los días y los números de ejemplo (participantes, porcentajes) son una propuesta para ajustar.
- Las imágenes y los audios del chat no estaban en el archivo: aparecen como espacios reservados.

Para regenerar el HTML después de editar `fuente/portal.html` o `reto-gratitud.json`: `python3 maqueta/construir.py` (necesita `npm ci` hecho, por las fuentes).

## Propuestas de landing (`landing-mth.html`)
Tres diseños alternativos para la página pública de MTH, en un solo archivo que se abre con doble clic. Arriba se cambia entre **A · Aurora** (oscura, brillo naranja, tipografía enorme), **B · Bento** (clara, tarjetas de distintos tamaños) y **C · Aula amable** (cálida y redondeada), y entre computador y teléfono. Las fotos son espacios reservados y "Ejemplo" marca productos de muestra. Se regenera con `python3 maqueta/construir.py` desde `maqueta/fuente/landing.html`.

## Maqueta del portal: funciones que ya sirven (`portal-mth.html`)

Sigue siendo una maqueta (no hay servidor ni cuentas), pero ahora **guarda lo que haces en el navegador** (`localStorage`) y el constructor funciona de verdad:

- **Constructor del reto (vista Profesor):** tocar un día lo abre; se editan título, consigna, hora de publicación y pregunta para el grupo; se agregan, ordenan y quitan pasos (lista, agradecer por adelantado, reflexión, encuesta, lectura, frase, nocturna); se agregan medios (audio, imagen, video, PDF) con archivo opcional de hasta 600 KB; se puede copiar un día a otro, vaciarlo, y editar los datos del reto y de sus etapas.
- **Borradores y publicación:** un día nuevo nace como borrador (punto naranja) y el alumno no lo ve hasta publicarlo, día por día o todos juntos.
- **Vista previa como alumno:** abre el día tal como lo ve el alumno; lo que se escriba ahí se descarta al salir.
- **Alumno:** sus respuestas y los días terminados se conservan al recargar. La barra superior permite simular qué día es "hoy".
- **Participantes:** inscribir por correo, aprobar solicitudes y publicar avisos (aparecen en el inicio del alumno).
- **Exportar / importar** el reto en JSON, y **Restablecer maqueta** para volver al estado de ejemplo.

Los datos se quedan solo en el navegador donde se usan: otra computadora o el modo incógnito empiezan de cero.
