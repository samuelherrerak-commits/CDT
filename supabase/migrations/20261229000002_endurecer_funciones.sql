-- Correcciones del revisor de seguridad de Supabase:
-- 1) funciones sin search_path fijo; 2) crear_perfil() es solo del trigger, nadie debe poder llamarla por la API.
alter function fijar_inicio() set search_path = public;
alter function validar_actividad() set search_path = public;
alter function entrega_actualizada() set search_path = public;
alter function latido() set search_path = public;
revoke execute on function crear_perfil() from public, anon, authenticated;
