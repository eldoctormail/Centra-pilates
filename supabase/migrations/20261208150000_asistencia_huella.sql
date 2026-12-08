-- Asistencia con lector de huellas ZKTeco (fork de Argentina, 8-dic-2026).
--
-- Los lectores de ZKTeco con «ADMS» / «Push» (SpeedFace, MB460, K40, F18…)
-- mandan cada marcación por HTTP a un servidor propio (`/iclock/cdata`). Centra
-- las recibe (app/iclock/[...ruta]/route.ts), averigua de qué clienta es el ID
-- de usuario del lector y marca la asistencia en la clase que tiene reservada
-- a esa hora con la MISMA regla que el QR de la puerta
-- (lib/acceso/escanear-servidor.ts → accesoDeSocia): su reserva para esa clase
-- decide, nunca el lector. Sin reserva, con la cuota impaga o la ficha
-- desactivada, no se marca nada y recepción lo ve en el historial de accesos.
--
-- Apagado de serie (`studios.asistencia_huella`): solo funciona en el estudio
-- que lo activa en Configuración › Integraciones › Lector de huellas.
--
-- ── huella_equipos ───────────────────────────────────────────────────────────
-- Los lectores del estudio. El protocolo Push no lleva contraseña: el equipo se
-- identifica con su número de serie (`SN=`). Centra solo acepta marcaciones de
-- un número de serie dado de alta, activo, en un estudio con la función
-- encendida; cualquier otro recibe la misma respuesta que uno válido pero no se
-- procesa nada. Un número de serie es de UN estudio (único global).
-- `token_hash`: para la otra puerta, `/api/huella/marcaciones`, pensada para un
-- programa puente que lee el lector en la red del estudio y reenvía con
-- `Authorization: Bearer <token>` (sha256 del token; el token se enseña una vez).
--
-- ── huella_vinculos ──────────────────────────────────────────────────────────
-- Qué ID de usuario del lector («No. de usuario», el PIN) es qué clienta. Uno por
-- clienta y uno por ID en cada estudio: todos los lectores del estudio comparten
-- la numeración. NO se guarda la huella: vive solo en el lector.
--
-- ── huella_marcaciones ───────────────────────────────────────────────────────
-- Cada marcación recibida, con su resultado. La clave única
-- (studio_id, fuente, pin, marcada_en) es la que evita duplicados: el lector
-- reenvía lo que cree no entregado y la segunda vez no se procesa. `fuente` es
-- el id del equipo o 'simulador' (el modo de prueba del panel).
--
-- Las tres tablas: solo service_role (la ruta comprueba el rol). RLS activada
-- con la política restrictiva de la verificación en dos pasos, como todas.
--
-- ── accesos_escaneos ─────────────────────────────────────────────────────────
-- Una marcación con huella deja su fila en el historial de accesos, como un QR:
-- origen 'HUELLA', sin persona detrás (`actor_uid` NULL, `actor_rol`
-- 'LECTOR_HUELLA'), y un motivo nuevo, 'HUELLA_NO_VINCULADA', para el ID que
-- todavía no es de ninguna clienta.
--
-- RGPD: huella_vinculos y huella_marcaciones se BORRAN al suprimir a la clienta
-- (20261208150100_anonimizar_socio_huella.sql). Retención de las marcaciones:
-- 12 meses, como el historial de accesos.
--
-- Despliegue (servidor propio): `deploy/scripts/migrar.sh ~/supabase-project`
-- y después la imagen nueva. Es aditiva: el código viejo no la usa.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.studios add column if not exists asistencia_huella boolean not null default false;
comment on column public.studios.asistencia_huella is
  'Asistencia con lector de huellas ZKTeco (Push/ADMS). Apagada de serie. La escribe /api/huella/config (solo la propietaria).';

-- ── Equipos ─────────────────────────────────────────────────────────────────
create table if not exists public.huella_equipos (
  id text primary key,
  studio_id text not null references public.studios(id) on delete cascade,
  numero_serie text not null check (numero_serie ~ '^[A-Z0-9_-]{4,40}$'),
  nombre text not null default 'Lector de huellas' check (char_length(nombre) between 1 and 60),
  token_hash text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  ultimo_contacto_en timestamptz,
  constraint huella_equipos_serie_unq unique (numero_serie)
);
create index if not exists huella_equipos_studio_idx on public.huella_equipos (studio_id);
create unique index if not exists huella_equipos_token_unq on public.huella_equipos (token_hash) where token_hash is not null;

comment on table public.huella_equipos is
  'Lectores de huellas ZKTeco de cada estudio, por número de serie. Solo service_role (lib/huella/).';

-- ── Vínculos ID del lector ↔ clienta ────────────────────────────────────────
create table if not exists public.huella_vinculos (
  studio_id text not null references public.studios(id) on delete cascade,
  pin text not null check (pin ~ '^[0-9A-Za-z]{1,24}$'),
  socio_id text not null references public.socios(id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (studio_id, pin),
  constraint huella_vinculos_una_por_clienta unique (studio_id, socio_id)
);

comment on table public.huella_vinculos is
  'Qué ID de usuario del lector de huellas es qué clienta. La huella vive solo en el lector. Solo service_role.';

-- ── Marcaciones ─────────────────────────────────────────────────────────────
create table if not exists public.huella_marcaciones (
  id bigint generated always as identity primary key,
  studio_id text not null references public.studios(id) on delete cascade,
  fuente text not null,
  pin text not null,
  marcada_en timestamptz not null,
  recibida_en timestamptz not null default now(),
  socio_id text references public.socios(id) on delete cascade,
  escaneo_id bigint,
  resultado text check (resultado in ('PERMITIDO', 'REVISAR', 'DENEGADO')),
  motivo text,
  asistencia_marcada boolean not null default false,
  constraint huella_marcaciones_sin_duplicar unique (studio_id, fuente, pin, marcada_en)
);
create index if not exists huella_marcaciones_studio_idx on public.huella_marcaciones (studio_id, marcada_en desc);
create index if not exists huella_marcaciones_socio_idx on public.huella_marcaciones (socio_id) where socio_id is not null;

comment on table public.huella_marcaciones is
  'Cada marcación recibida de un lector de huellas, con su resultado. La clave única evita procesar dos veces un reenvío. Solo service_role.';

-- ── Permisos: solo el servidor ──────────────────────────────────────────────
alter table public.huella_equipos enable row level security;
alter table public.huella_vinculos enable row level security;
alter table public.huella_marcaciones enable row level security;
revoke all on table public.huella_equipos from public, anon, authenticated;
revoke all on table public.huella_vinculos from public, anon, authenticated;
revoke all on table public.huella_marcaciones from public, anon, authenticated;
grant select, insert, update, delete on table public.huella_equipos to service_role;
grant select, insert, update, delete on table public.huella_vinculos to service_role;
grant select, insert, update, delete on table public.huella_marcaciones to service_role;

drop policy if exists exige_doble_factor on public.huella_equipos;
create policy exige_doble_factor on public.huella_equipos as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));
drop policy if exists exige_doble_factor on public.huella_vinculos;
create policy exige_doble_factor on public.huella_vinculos as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));
drop policy if exists exige_doble_factor on public.huella_marcaciones;
create policy exige_doble_factor on public.huella_marcaciones as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));

-- ── El historial de accesos acepta la huella ────────────────────────────────
alter table public.accesos_escaneos alter column actor_uid drop not null;

alter table public.accesos_escaneos drop constraint if exists accesos_escaneos_origen_check;
alter table public.accesos_escaneos add constraint accesos_escaneos_origen_check
  check (origen in ('PANEL', 'APP_INSTRUCTORA', 'HUELLA'));

-- Sin persona detrás solo lo que leyó un lector.
alter table public.accesos_escaneos drop constraint if exists accesos_escaneos_actor_coherente;
alter table public.accesos_escaneos add constraint accesos_escaneos_actor_coherente
  check (actor_uid is not null or origen = 'HUELLA');

alter table public.accesos_escaneos drop constraint if exists accesos_escaneos_motivo_check;
alter table public.accesos_escaneos add constraint accesos_escaneos_motivo_check check (motivo in (
    -- Entra
    'RESERVA_CONFIRMADA', 'PLAZA_FIJA', 'YA_ENTRO',
    -- Lo decide quien escanea
    'PENDIENTE_APROBACION', 'CLIENTA_DESACTIVADA', 'IMPAGO', 'VARIAS_CLASES',
    -- No entra
    'SIN_RESERVA', 'RESERVA_CANCELADA', 'LISTA_ESPERA', 'NO_ASISTIO', 'RESERVA_OTRA_CLASE',
    'CLASE_CANCELADA', 'CLASE_TERMINADA', 'CLASE_NO_EMPEZADA', 'SIN_CLASE_AHORA',
    'QR_NO_RECONOCIDO', 'QR_SUSTITUIDO', 'QR_OTRO_ESTUDIO',
    -- Lector de huellas: un ID que no es de ninguna clienta
    'HUELLA_NO_VINCULADA',
    -- Tras decidir un 🟠
    'APROBADA_SIN_PLAZA', 'CLASE_YA_EMPEZADA', 'NO_PERMITIDO'
  ));

-- ── Retención: 12 meses, como el historial de accesos ───────────────────────
select cron.unschedule('purgar-marcaciones-huella')
where exists (select 1 from cron.job where jobname = 'purgar-marcaciones-huella');
select cron.schedule(
  'purgar-marcaciones-huella',
  '55 4 * * *',
  $$delete from public.huella_marcaciones where marcada_en < now() - interval '12 months'$$
);

-- ── Comprobación de permisos al aplicar ─────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['huella_equipos', 'huella_vinculos', 'huella_marcaciones'] loop
    if has_table_privilege('anon', 'public.' || t, 'SELECT')
       or has_table_privilege('anon', 'public.' || t, 'INSERT')
       or has_table_privilege('authenticated', 'public.' || t, 'SELECT')
       or has_table_privilege('authenticated', 'public.' || t, 'INSERT')
       or has_table_privilege('authenticated', 'public.' || t, 'UPDATE')
       or has_table_privilege('authenticated', 'public.' || t, 'DELETE') then
      raise exception '%: el cliente no puede leer ni escribir esta tabla', t;
    end if;
    if not has_table_privilege('service_role', 'public.' || t, 'INSERT') then
      raise exception '%: el servidor no podría escribirla', t;
    end if;
  end loop;
  if has_column_privilege('authenticated', 'public.studios', 'asistencia_huella', 'UPDATE') then
    raise exception 'studios.asistencia_huella: la activa solo el servidor';
  end if;
end
$$;
