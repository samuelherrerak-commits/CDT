-- Avisos diarios del reto: a quién hay que avisar hoy. Solo la puede llamar el servidor (service_role) desde la función
-- Edge `avisos-diarios`; ni los alumnos ni el público pueden listar a quién le toca un aviso.
create or replace function usuarios_para_aviso()
returns table (email text, nombre text, reto_slug text, reto_titulo text, dia int, actividad_titulo text, racha int)
language plpgsql stable security definer set search_path = public as $$
declare f record; d int; r int;
begin
  for f in
    select p.email, p.nombre, i.id as ins, i.reto_id, rt.slug, rt.titulo, a.id as act, a.titulo as acttit, public.dia_actual(i.id) as hoy
    from inscripciones i
    join perfiles p on p.id = i.alumno_id and p.activo
    join retos rt on rt.id = i.reto_id
    join actividades a on a.reto_id = i.reto_id and a.dia = public.dia_actual(i.id) and a.estado = 'publicada'
    where i.estado = 'activa' and public.dia_actual(i.id) > 0
      and not exists (select 1 from entregas e where e.inscripcion_id = i.id and e.actividad_id = a.id and e.completada_en is not null)
  loop
    -- Racha hasta ayer: días completados seguidos que terminan en el día anterior.
    r := 0; d := f.hoy - 1;
    while d >= 1 and exists (select 1 from entregas e join actividades x on x.id = e.actividad_id
                             where e.inscripcion_id = f.ins and x.dia = d and e.completada_en is not null) loop
      r := r + 1; d := d - 1;
    end loop;
    email := f.email; nombre := f.nombre; reto_slug := f.slug; reto_titulo := f.titulo; dia := f.hoy; actividad_titulo := f.acttit; racha := r;
    return next;
  end loop;
end $$;
revoke all on function usuarios_para_aviso() from public, anon, authenticated;
grant execute on function usuarios_para_aviso() to service_role;
