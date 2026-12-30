-- La clave REST de OneSignal puede vivir en el vault de la base (secreto `onesignal_api_key`) en vez de como secreto de la
-- función Edge. Solo el servidor (service_role) puede leerla; nunca está en el repositorio.
create or replace function onesignal_clave() returns text
language sql stable security definer set search_path = public, vault as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'onesignal_api_key' limit 1
$$;
revoke all on function onesignal_clave() from public, anon, authenticated;
grant execute on function onesignal_clave() to service_role;
