-- Aspecto de cada día: color y dibujo con los que se ve la actividad (la misma identidad de las láminas).
-- { "color": "naranja|indigo|azul|amarillo|verde", "dibujo": "<nombre>", "momento": "Al despertar" }. Vacío = la app elige uno por el número del día.
alter table actividades add column tema jsonb not null default '{}' check (jsonb_typeof(tema) = 'object');
