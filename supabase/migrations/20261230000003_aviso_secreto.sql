-- El secreto que protege la función `avisos-diarios` vive en el vault de la base y lo genera la propia base:
-- ninguna persona (ni el asistente) lo ve ni lo copia. pg_cron lo lee del vault para llamar a la función, y la función
-- le pregunta a la base si el que llegó es el correcto.
create or replace function aviso_secreto_ok(p text) returns boolean
language sql stable security definer set search_path = public, vault as $$
  select coalesce(p, '') <> '' and exists (select 1 from vault.decrypted_secrets where name = 'aviso_secret' and decrypted_secret = p)
$$;
revoke all on function aviso_secreto_ok(text) from public, anon, authenticated;
grant execute on function aviso_secreto_ok(text) to service_role;
