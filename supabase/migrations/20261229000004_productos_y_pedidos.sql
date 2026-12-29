-- Productos de MTH (lo que se vende o se regala en la landing) y pedidos de compra.
-- Un producto desbloquea un reto. Hoy los pagos se reportan a mano (referencia + comprobación del administrador);
-- cuando haya pasarela, el webhook llamará a la misma lógica que `resolver_pedido`.

create type estado_pedido as enum ('pendiente', 'aprobado', 'rechazado');

create table productos (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  tipo               text not null default 'reto' check (tipo in ('reto', 'curso', 'taller', 'ejercicio')),
  titulo             text not null,
  resumen            text,                                   -- una frase, para la tarjeta
  descripcion        text,                                   -- el texto largo de la página del producto
  reto_id            uuid references retos (id) on delete set null,   -- lo que se desbloquea al comprar
  precio_centavos    int  not null default 0 check (precio_centavos >= 0),
  moneda             text not null default 'USD' check (moneda in ('USD', 'EUR', 'VES', 'COP')),
  portada_url        text,
  color              text not null default 'brand' check (color in ('brand', 'teal', 'ochre', 'dusk', 'ink')),
  beneficios         jsonb not null default '[]' check (jsonb_typeof(beneficios) = 'array'),   -- ["texto", ...]
  temario            jsonb not null default '[]' check (jsonb_typeof(temario) = 'array'),      -- [{titulo, detalle, dias}] (público, sin el contenido de las actividades)
  instrucciones_pago text,                                   -- cómo pagar: lo escribe el administrador
  publicado          boolean not null default false,
  destacado          boolean not null default false,
  orden              int  not null default 0,
  creado             timestamptz not null default now()
);

create table pedidos (
  id              uuid primary key default gen_random_uuid(),
  producto_id     uuid not null references productos (id) on delete restrict,
  alumno_id       uuid not null references perfiles (id) on delete cascade,
  estado          estado_pedido not null default 'pendiente',
  monto_centavos  int  not null check (monto_centavos > 0),
  moneda          text not null,
  metodo          text not null,
  referencia      text not null,
  nota            text,
  creado          timestamptz not null default now(),
  resuelto_en     timestamptz,
  resuelto_por    uuid references perfiles (id) on delete set null
);
-- Una sola solicitud pendiente por persona y producto, y una referencia de pago no se puede usar dos veces.
create unique index pedidos_un_pendiente on pedidos (producto_id, alumno_id) where estado = 'pendiente';
create unique index pedidos_referencia_unica on pedidos (lower(metodo), lower(referencia)) where estado in ('pendiente', 'aprobado');

alter table productos enable row level security;
alter table pedidos   enable row level security;

-- Cualquiera (sin iniciar sesión) ve los productos publicados: es la landing. Los administradores ven todos.
create policy productos_publico on productos for select to anon using (publicado);
create policy productos_ver     on productos for select to authenticated using (publicado or es_admin());
create policy productos_admin   on productos for all    to authenticated using (es_admin()) with check (es_admin());
-- Cada persona ve sus pedidos; el administrador, todos. Nadie escribe pedidos directamente: solo por las funciones de abajo.
create policy pedidos_ver on pedidos for select to authenticated using (alumno_id = auth.uid() or es_admin());

-- Privilegios explícitos (Supabase concede por defecto en tablas nuevas).
revoke all on productos, pedidos from anon, authenticated;
grant select (id, slug, tipo, titulo, resumen, descripcion, portada_url, color, beneficios, temario, precio_centavos, moneda, destacado, orden, publicado)
  on productos to anon;                                       -- sin instrucciones_pago ni reto_id
grant select, insert, update, delete on productos to authenticated;   -- RLS limita la escritura al administrador
grant select on pedidos to authenticated;

-- ---------- funciones ----------
-- Inscribe (o reactiva) a una persona en un reto.
create function inscribir_(p_reto uuid, p_alumno uuid, p_origen origen_inscripcion) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into inscripciones (reto_id, alumno_id, origen) values (p_reto, p_alumno, p_origen)
  on conflict (reto_id, alumno_id) do update
    set estado = case when inscripciones.estado = 'cancelada' then 'activa'::estado_inscripcion else inscripciones.estado end
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function inscribir_(uuid, uuid, origen_inscripcion) from public, anon, authenticated;

-- Producto gratuito: la persona se une sola. Si cuesta, hay que pagarlo (el precio lo decide el servidor).
create function reclamar_gratis(p_slug text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v productos%rowtype;
begin
  if auth.uid() is null or rol_actual() is null then raise exception 'Inicia sesión'; end if;
  select * into v from productos where slug = p_slug and publicado and precio_centavos = 0;
  if not found then raise exception 'Este producto no es gratuito o no está disponible'; end if;
  if v.reto_id is null or not exists (select 1 from retos where id = v.reto_id and estado = 'publicado') then
    raise exception 'Este producto todavía no tiene contenido para unirte';
  end if;
  return inscribir_(v.reto_id, auth.uid(), 'enlace');
end $$;

-- La persona reporta su pago. El monto sale del producto, nunca del navegador.
create function crear_pedido(p_slug text, p_metodo text, p_referencia text, p_nota text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v productos%rowtype; v_id uuid; m text := btrim(coalesce(p_metodo, '')); r text := btrim(coalesce(p_referencia, ''));
begin
  if auth.uid() is null or rol_actual() is null then raise exception 'Inicia sesión'; end if;
  select * into v from productos where slug = p_slug and publicado;
  if not found then raise exception 'Este producto no está disponible'; end if;
  if v.precio_centavos = 0 then raise exception 'Este producto es gratis: puedes unirte directamente'; end if;
  if m = '' or length(r) < 3 then raise exception 'Indica el método de pago y la referencia'; end if;
  if v.reto_id is not null and exists (select 1 from inscripciones where reto_id = v.reto_id and alumno_id = auth.uid() and estado in ('activa', 'completada', 'pausada')) then
    raise exception 'Ya tienes este producto';
  end if;
  if exists (select 1 from pedidos where producto_id = v.id and alumno_id = auth.uid() and estado = 'pendiente') then
    raise exception 'Ya tienes un pago en revisión para este producto';
  end if;
  insert into pedidos (producto_id, alumno_id, monto_centavos, moneda, metodo, referencia, nota)
  values (v.id, auth.uid(), v.precio_centavos, v.moneda, left(m, 40), left(r, 80), left(nullif(btrim(coalesce(p_nota, '')), ''), 300))
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Esa referencia de pago ya fue registrada';
end $$;

-- El administrador aprueba (inscribe a la persona en el reto) o rechaza.
create function resolver_pedido(p_id uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v pedidos%rowtype; v_reto uuid;
begin
  if not es_admin() then raise exception 'Solo el administrador resuelve pedidos'; end if;
  select * into v from pedidos where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  if v.estado <> 'pendiente' then raise exception 'Este pedido ya fue resuelto'; end if;
  update pedidos set estado = case when p_aprobar then 'aprobado'::estado_pedido else 'rechazado'::estado_pedido end,
                     resuelto_en = now(), resuelto_por = auth.uid() where id = p_id;
  if p_aprobar then
    select reto_id into v_reto from productos where id = v.producto_id;
    if v_reto is not null then perform inscribir_(v_reto, v.alumno_id, 'pago'); end if;
  end if;
end $$;

revoke execute on function reclamar_gratis(text), crear_pedido(text, text, text, text), resolver_pedido(uuid, boolean) from public, anon;
grant execute on function reclamar_gratis(text), crear_pedido(text, text, text, text), resolver_pedido(uuid, boolean) to authenticated;

-- Con productos, el acceso a un reto pasa por ellos: se cierra la unión directa que había por `retos.abierto`.
update retos set abierto = false;
