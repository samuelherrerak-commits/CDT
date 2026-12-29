-- Usuarios que vienen de la contabilidad del tiempo (Google Sheets) + inicio de sesión con Google + unirse a un reto.
--
-- No se importan contraseñas: los hashes de la hoja no son compatibles con Supabase Auth, y de todos modos
-- la gente entra con Google o crea/recupera su contraseña por correo. Lo que sí se conserva es nombre, rol y
-- horario de sueño, que se aplican automáticamente la primera vez que la persona confirma su correo.

alter table perfiles add column hora_dormir time, add column hora_despertar time;
alter table retos add column abierto boolean not null default false;   -- true = cualquiera con cuenta puede unirse

create table invitados (
  email          text primary key check (email = lower(email)),
  nombre         text not null default '',
  rol            rol_usuario not null default 'alumno',
  hora_dormir    time,
  hora_despertar time,
  creado         timestamptz not null default now()
);
alter table invitados enable row level security;       -- sin políticas ni permisos: solo el servidor la lee
revoke all on invitados from anon, authenticated;

-- El nombre de Google llega como full_name o name.
create or replace function crear_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, nombre)
  values (new.id, lower(new.email),
          coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), ''));
  return new;
end $$;

-- Aplica la invitación (rol, nombre, horario) SOLO cuando el correo está verificado. Si no, quien se registre con el
-- correo de otra persona (sin poder confirmarlo) se quedaría con su rol. Con Google el correo llega ya verificado.
-- El nombre del trigger lo hace correr después de "al_crear_usuario" (los triggers van en orden alfabético).
create function aplicar_invitacion() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is null then return new; end if;
  update perfiles p
     set rol = i.rol,
         nombre = case when p.nombre = '' then i.nombre else p.nombre end,
         hora_dormir = i.hora_dormir,
         hora_despertar = i.hora_despertar
    from invitados i
   where p.id = new.id and i.email = lower(new.email);
  return new;
end $$;
create trigger al_invitacion_usuario after insert or update of email_confirmed_at on auth.users
  for each row execute function aplicar_invitacion();
revoke execute on function aplicar_invitacion() from public, anon, authenticated;

-- Unirse a un reto abierto: la inscripción empieza hoy (cada persona vive el reto desde su propio día 1).
create function unirme_al_reto(p_slug text) returns uuid language plpgsql security definer set search_path = public as $$
declare v_reto retos%rowtype; v_id uuid;
begin
  if auth.uid() is null or rol_actual() is null then raise exception 'Inicia sesión'; end if;
  select * into v_reto from retos where slug = p_slug and estado = 'publicado' and abierto;
  if not found then raise exception 'Este reto no está abierto'; end if;
  insert into inscripciones (reto_id, alumno_id, origen) values (v_reto.id, auth.uid(), 'enlace')
  on conflict (reto_id, alumno_id) do update set estado = case when inscripciones.estado = 'cancelada' then 'activa'::estado_inscripcion else inscripciones.estado end
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function unirme_al_reto(text) from public, anon;
grant execute on function unirme_al_reto(text) to authenticated;
