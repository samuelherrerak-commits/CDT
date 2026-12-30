-- Panel de gestión: anuncios con notificación push.
-- Quién puede enviar un anuncio (lo comprueba la función Edge con la sesión de la persona) y a quién le llega (solo el servidor).

alter table anuncios add column push_enviado timestamptz;   -- cuándo salió la notificación; evita mandarla dos veces

-- ¿Esta persona puede notificar este anuncio? Administrador siempre; profesor solo si es de su reto.
create function puede_anunciar(p_anuncio uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from anuncios a where a.id = p_anuncio and (es_admin() or (a.destino = 'reto' and es_coach(a.reto_id))))
$$;
revoke all on function puede_anunciar(uuid) from public, anon;
grant execute on function puede_anunciar(uuid) to authenticated;

-- Correos de quienes deben recibir la notificación de un anuncio. Solo el servidor (service_role).
create function destinatarios_anuncio(p_anuncio uuid) returns table (email text)
language sql stable security definer set search_path = public as $$
  select lower(p.email) from anuncios a join perfiles p on p.activo
  where a.id = p_anuncio and (
    a.destino = 'todos'
    or (a.destino = 'alumnos' and p.rol = 'alumno')
    or (a.destino = 'reto' and exists (select 1 from inscripciones i where i.reto_id = a.reto_id and i.alumno_id = p.id and i.estado in ('activa', 'completada'))))
$$;
revoke all on function destinatarios_anuncio(uuid) from public, anon, authenticated;
grant execute on function destinatarios_anuncio(uuid) to service_role;

-- El servidor marca el anuncio como notificado (la columna no la puede escribir nadie más).
create function marcar_anuncio_notificado(p_anuncio uuid) returns void
language sql security definer set search_path = public as $$ update anuncios set push_enviado = now() where id = p_anuncio $$;
revoke all on function marcar_anuncio_notificado(uuid) from public, anon, authenticated;
grant execute on function marcar_anuncio_notificado(uuid) to service_role;

-- push_enviado solo lo cambia el servidor. Un revoke por columna no sirve si existe el permiso de tabla completa:
-- se quita el de tabla y se concede columna por columna lo que sí se puede escribir.
revoke insert, update on anuncios from authenticated;
grant insert (reto_id, titulo, mensaje, destino, enlace, creado_por) on anuncios to authenticated;
grant update (reto_id, titulo, mensaje, destino, enlace) on anuncios to authenticated;
alter table anuncios alter column creado_por set default auth.uid();
