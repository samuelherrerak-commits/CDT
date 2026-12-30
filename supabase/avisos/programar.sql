-- Programa los dos avisos diarios (pg_cron + pg_net). Se ejecuta UNA vez en el SQL Editor del proyecto MTH.
-- 1) Antes, en Database → Extensions, activa pg_cron y pg_net.
-- 2) El secreto de la llamada lo genera la base y queda en el vault; nadie lo ve. (Requiere la migración 20261230000003.)
select vault.create_secret(encode(gen_random_bytes(32), 'hex'), 'aviso_secret')
where not exists (select 1 from vault.secrets where name = 'aviso_secret');

-- 7:00 a.m. hora de Caracas (UTC-4, sin horario de verano) = 11:00 UTC: "ya está lista tu actividad de hoy"
select cron.schedule('avisos-manana', '0 11 * * *', $$
  select net.http_post(
    url := 'https://lksavsafgkvkjelkseqa.supabase.co/functions/v1/avisos-diarios',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'aviso_secret')),
    body := '{"momento":"manana"}'::jsonb) $$);

-- 7:00 p.m. hora de Caracas = 23:00 UTC: solo a quien aún no hizo su día
select cron.schedule('avisos-tarde', '0 23 * * *', $$
  select net.http_post(
    url := 'https://lksavsafgkvkjelkseqa.supabase.co/functions/v1/avisos-diarios',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'aviso_secret')),
    body := '{"momento":"tarde"}'::jsonb) $$);

-- Para apagarlos:  select cron.unschedule('avisos-manana'); select cron.unschedule('avisos-tarde');
