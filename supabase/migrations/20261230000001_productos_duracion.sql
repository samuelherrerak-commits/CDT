-- Duración del producto (se muestra en la landing y en su página) y lectura pública de `creado`.
-- La landing fallaba con "permission denied for table productos" porque ordenaba por `creado`, columna que el
-- visitante sin sesión no podía leer. El sitio ya no la usa para ordenar, pero se concede por si se necesita.
alter table productos add column duracion_dias int check (duracion_dias is null or duracion_dias between 1 and 3650);
grant select (duracion_dias, creado) on productos to anon;
update productos set duracion_dias = 28 where slug = 'reto-gratitud-2026' and duracion_dias is null;
