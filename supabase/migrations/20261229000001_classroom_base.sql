-- Classroom MTH · esquema base
-- Jerarquía: reto → etapas (subretos) → actividades (una por día).  Alumno → inscripción → entregas.
-- Seguridad: todo con RLS. Lo importante: un alumno NO puede leer las actividades de días que aún no le tocan.

create type rol_usuario        as enum ('admin', 'profesor', 'alumno');
create type estado_reto        as enum ('borrador', 'publicado', 'archivado');
create type modo_inicio        as enum ('individual', 'cohorte');
create type estado_actividad   as enum ('borrador', 'publicada');
create type estado_inscripcion as enum ('activa', 'completada', 'pausada', 'cancelada');
create type origen_inscripcion as enum ('manual', 'enlace', 'codigo', 'pago');
create type destino_anuncio    as enum ('todos', 'alumnos', 'reto');

-- ---------- tablas ----------
create table perfiles (
  id      uuid primary key references auth.users (id) on delete cascade,
  nombre  text not null default '',
  email   text not null,
  rol     rol_usuario not null default 'alumno',
  activo  boolean not null default true,
  creado  timestamptz not null default now()
);

create table retos (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  titulo        text not null,
  subtitulo     text,
  descripcion   text,
  duracion_dias int  not null check (duracion_dias between 1 and 365),
  coach_id      uuid references perfiles (id) on delete set null,
  estado        estado_reto not null default 'borrador',
  modo_inicio   modo_inicio not null default 'individual',
  fecha_fija    date,
  zona_horaria  text not null default 'America/Caracas',
  creado_por    uuid references perfiles (id) on delete set null,
  creado        timestamptz not null default now(),
  check (modo_inicio <> 'cohorte' or fecha_fija is not null)
);

create table etapas (
  id        uuid primary key default gen_random_uuid(),
  reto_id   uuid not null references retos (id) on delete cascade,
  orden     int  not null check (orden >= 1),
  titulo    text not null,
  objetivo  text,
  dia_desde int  not null check (dia_desde >= 1),
  dia_hasta int  not null,
  unique (reto_id, orden),
  check (dia_desde <= dia_hasta)
);

create table actividades (
  id               uuid primary key default gen_random_uuid(),
  reto_id          uuid not null references retos (id) on delete cascade,
  etapa_id         uuid references etapas (id) on delete set null,
  dia              int  not null check (dia >= 1),
  titulo           text not null,
  consigna         text not null default '',            -- la "orden del profesor"
  estado           estado_actividad not null default 'borrador',
  hora_publicacion time not null default '06:00',        -- para los avisos; el día se desbloquea a las 00:00
  medios           jsonb not null default '[]' check (jsonb_typeof(medios) = 'array'),  -- [{tipo, titulo, url?}]
  pasos            jsonb not null default '[]' check (jsonb_typeof(pasos) = 'array'),   -- [{tipo, titulo, meta?, ...}]
  unique (reto_id, dia)
);

create table inscripciones (
  id           uuid primary key default gen_random_uuid(),
  reto_id      uuid not null references retos (id) on delete cascade,
  alumno_id    uuid not null references perfiles (id) on delete cascade,
  fecha_inicio date not null default ((now() at time zone 'America/Caracas')::date),
  estado       estado_inscripcion not null default 'activa',
  origen       origen_inscripcion not null default 'manual',
  creada       timestamptz not null default now(),
  unique (reto_id, alumno_id)
);

create table entregas (
  id                 uuid primary key default gen_random_uuid(),
  inscripcion_id     uuid not null references inscripciones (id) on delete cascade,
  actividad_id       uuid not null references actividades (id) on delete cascade,
  respuestas         jsonb not null default '{}' check (jsonb_typeof(respuestas) = 'object'),
  completada_en      timestamptz,
  comentario_profesor text,
  actualizada        timestamptz not null default now(),
  unique (inscripcion_id, actividad_id)
);

create table anuncios (
  id         uuid primary key default gen_random_uuid(),
  reto_id    uuid references retos (id) on delete cascade,
  titulo     text not null,
  mensaje    text not null,
  destino    destino_anuncio not null default 'todos',
  enlace     text,
  creado_por uuid references perfiles (id) on delete set null,
  creado     timestamptz not null default now(),
  check (destino <> 'reto' or reto_id is not null)
);

create table eventos (
  id         bigint generated always as identity primary key,
  usuario_id uuid references perfiles (id) on delete set null,
  tipo       text not null,
  detalle    jsonb not null default '{}',
  creado     timestamptz not null default now()
);

create index on etapas (reto_id);
create index on actividades (reto_id, dia);
create index on inscripciones (alumno_id);
create index on entregas (actividad_id);
create index on anuncios (creado desc);

-- ---------- funciones ----------
-- SECURITY DEFINER para poder consultar perfiles/retos sin caer en recursión de las políticas.
create function rol_actual() returns rol_usuario language sql stable security definer set search_path = public as
$$ select rol from perfiles where id = auth.uid() and activo $$;

create function es_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(rol_actual() = 'admin', false) $$;

create function es_coach(p_reto uuid) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(rol_actual() in ('admin', 'profesor'), false)
          and exists (select 1 from retos where id = p_reto and coach_id = auth.uid()) $$;

-- Día del reto en el que va la inscripción (0 = aún no empieza; tope = duración del reto).
create function dia_actual(p_inscripcion uuid) returns int language sql stable security definer set search_path = public as
$$ select case when i.estado = 'cancelada' then 0
               else least(r.duracion_dias, greatest(0, ((now() at time zone r.zona_horaria)::date - i.fecha_inicio) + 1)) end
   from inscripciones i join retos r on r.id = i.reto_id where i.id = p_inscripcion $$;

create function esta_inscrita(p_reto uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from inscripciones where reto_id = p_reto and alumno_id = auth.uid() and estado in ('activa', 'completada')) $$;

create function puede_ver_dia(p_reto uuid, p_dia int) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from inscripciones i
                  where i.reto_id = p_reto and i.alumno_id = auth.uid() and i.estado in ('activa', 'completada')
                    and p_dia <= dia_actual(i.id)) $$;

-- Una actividad no puede quedar fuera de la duración del reto.
create function validar_actividad() returns trigger language plpgsql as $$
begin
  if new.dia > (select duracion_dias from retos where id = new.reto_id) then
    raise exception 'El día % excede la duración del reto', new.dia;
  end if;
  return new;
end $$;
create trigger actividad_dentro_del_reto before insert or update of dia, reto_id on actividades
  for each row execute function validar_actividad();

-- En un reto por cohorte todos empiezan el mismo día.
create function fijar_inicio() returns trigger language plpgsql as $$
declare r retos%rowtype;
begin
  select * into r from retos where id = new.reto_id;
  if r.modo_inicio = 'cohorte' then new.fecha_inicio := r.fecha_fija; end if;
  return new;
end $$;
create trigger inscripcion_fija_inicio before insert on inscripciones for each row execute function fijar_inicio();

create function entrega_actualizada() returns trigger language plpgsql as $$
begin new.actualizada := now(); return new; end $$;
create trigger entrega_fecha before update on entregas for each row execute function entrega_actualizada();

-- Cuenta nueva (Supabase Auth) → perfil de alumno.
create function crear_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, nombre) values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nombre', ''));
  return new;
end $$;
create trigger al_crear_usuario after insert on auth.users for each row execute function crear_perfil();

-- Acciones que no se pueden dejar como UPDATE directo (el alumno no debe poder tocar su propio rol ni los comentarios).
create function admin_cambiar_rol(p_id uuid, p_rol rol_usuario) returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Sin permiso'; end if;
  update perfiles set rol = p_rol where id = p_id;
end $$;

create function admin_activar(p_id uuid, p_activo boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Sin permiso'; end if;
  update perfiles set activo = p_activo where id = p_id;
end $$;

create function comentar_entrega(p_entrega uuid, p_texto text) returns void language plpgsql security definer set search_path = public as $$
declare v_reto uuid;
begin
  select i.reto_id into v_reto from entregas e join inscripciones i on i.id = e.inscripcion_id where e.id = p_entrega;
  if v_reto is null or not (es_admin() or es_coach(v_reto)) then raise exception 'Sin permiso'; end if;
  update entregas set comentario_profesor = nullif(trim(p_texto), '') where id = p_entrega;
end $$;

-- ---------- permisos de tabla (RLS decide fila por fila) ----------
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
grant select on perfiles, retos, etapas, actividades, inscripciones, entregas, anuncios, eventos to authenticated;
grant update (nombre) on perfiles to authenticated;                                 -- el rol y el estado solo por admin_*()
grant insert, update, delete on retos, etapas, actividades, anuncios to authenticated;
grant insert, update, delete on inscripciones to authenticated;
grant insert on entregas to authenticated;
grant update (respuestas, completada_en) on entregas to authenticated;              -- no el comentario del profesor
grant insert on eventos to authenticated;
revoke all on function admin_cambiar_rol, admin_activar, comentar_entrega from public, anon;
grant execute on function admin_cambiar_rol, admin_activar, comentar_entrega to authenticated;

-- ---------- RLS ----------
alter table perfiles      enable row level security;
alter table retos         enable row level security;
alter table etapas        enable row level security;
alter table actividades   enable row level security;
alter table inscripciones enable row level security;
alter table entregas      enable row level security;
alter table anuncios      enable row level security;
alter table eventos       enable row level security;

create policy perfiles_ver on perfiles for select to authenticated
  using (id = auth.uid() or es_admin() or exists (   -- el profesor ve a quienes están en sus retos
    select 1 from inscripciones i join retos r on r.id = i.reto_id where i.alumno_id = perfiles.id and r.coach_id = auth.uid()));
create policy perfiles_editar_propio on perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy retos_ver on retos for select to authenticated
  using (estado = 'publicado' or es_admin() or coach_id = auth.uid());
create policy retos_crear on retos for insert to authenticated
  with check (es_admin() or (rol_actual() = 'profesor' and coach_id = auth.uid()));
create policy retos_editar on retos for update to authenticated using (es_admin() or coach_id = auth.uid()) with check (es_admin() or coach_id = auth.uid());
create policy retos_borrar on retos for delete to authenticated using (es_admin());

create policy etapas_ver on etapas for select to authenticated using (es_admin() or es_coach(reto_id) or esta_inscrita(reto_id));
create policy etapas_escribir on etapas for all to authenticated using (es_admin() or es_coach(reto_id)) with check (es_admin() or es_coach(reto_id));

create policy actividades_ver on actividades for select to authenticated
  using (es_admin() or es_coach(reto_id) or (estado = 'publicada' and puede_ver_dia(reto_id, dia)));
create policy actividades_escribir on actividades for all to authenticated using (es_admin() or es_coach(reto_id)) with check (es_admin() or es_coach(reto_id));

create policy inscripciones_ver on inscripciones for select to authenticated using (alumno_id = auth.uid() or es_admin() or es_coach(reto_id));
create policy inscripciones_escribir on inscripciones for all to authenticated using (es_admin() or es_coach(reto_id)) with check (es_admin() or es_coach(reto_id));

create policy entregas_ver on entregas for select to authenticated
  using (exists (select 1 from inscripciones i where i.id = inscripcion_id and (i.alumno_id = auth.uid() or es_admin() or es_coach(i.reto_id))));
create policy entregas_crear on entregas for insert to authenticated
  with check (exists (select 1 from inscripciones i join actividades a on a.id = actividad_id and a.reto_id = i.reto_id
                      where i.id = inscripcion_id and i.alumno_id = auth.uid() and i.estado = 'activa'
                        and a.estado = 'publicada' and a.dia <= dia_actual(i.id)));
create policy entregas_editar on entregas for update to authenticated
  using (exists (select 1 from inscripciones i where i.id = inscripcion_id and i.alumno_id = auth.uid() and i.estado = 'activa'))
  with check (exists (select 1 from inscripciones i where i.id = inscripcion_id and i.alumno_id = auth.uid() and i.estado = 'activa'));

create policy anuncios_ver on anuncios for select to authenticated
  using (es_admin() or destino = 'todos'
         or (destino = 'alumnos' and rol_actual() = 'alumno')
         or (destino = 'reto' and (es_coach(reto_id) or esta_inscrita(reto_id))));
create policy anuncios_escribir on anuncios for all to authenticated
  using (es_admin() or (destino = 'reto' and es_coach(reto_id))) with check (es_admin() or (destino = 'reto' and es_coach(reto_id)));

create policy eventos_crear on eventos for insert to authenticated with check (usuario_id = auth.uid());
create policy eventos_ver on eventos for select to authenticated using (es_admin());

-- ---------- permisos de las funciones ----------
-- Por defecto Postgres deja ejecutar cualquier función a todo el mundo; aquí solo a quien inició sesión.
revoke execute on all functions in schema public from public, anon;
grant execute on function rol_actual(), es_admin(), es_coach(uuid), dia_actual(uuid), esta_inscrita(uuid), puede_ver_dia(uuid, int),
  admin_cambiar_rol(uuid, rol_usuario), admin_activar(uuid, boolean), comentar_entrega(uuid, text) to authenticated;

-- ---------- latido ----------
-- Consulta mínima que se puede llamar sin sesión (un Apps Script la usa una vez al día) para que el proyecto
-- gratuito no se pause por inactividad. Solo devuelve la hora del servidor.
create function latido() returns timestamptz language sql stable as $$ select now() $$;
revoke execute on function latido() from public;
grant execute on function latido() to anon, authenticated;
