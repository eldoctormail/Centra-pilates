-- Pago por transferencia y apto físico (fork de Argentina, 5-dic-2026).
--
-- ── 1. Pago por transferencia ────────────────────────────────────────────────
-- El estudio carga su alias o CBU/CVU (Configuración › Cobros y facturas › Pago por
-- transferencia) y la alumna, en Recibos de su app, ve esos datos, transfiere desde
-- su banco y AVISA «ya transferí», con el comprobante si quiere. El recibo NO se da
-- por cobrado ahí: queda «en revisión» (la app deja de ofrecer pagarlo y Mercado
-- Pago lo rechaza) hasta que el mostrador lo confirma en Cobros, que lo cobra por el
-- dueño único de «recibo cobrado» (`confirmarCobro`, método TRANSFERENCIA), o lo
-- rechaza con un motivo y la alumna vuelve a poder pagarlo.
--
-- Los datos de la cuenta son columnas de `studios` que solo escribe el servidor
-- (`/api/estudio/transferencia`, solo la dueña, como los datos SEPA): son la cuenta
-- donde entra el dinero. Sin GRANT de UPDATE a `authenticated`, a propósito.
--
-- `transferencias_avisadas`: un aviso por recibo y vez. Solo service_role (lo lee el
-- panel por `/api/cobros/transferencias`, que firma la URL del comprobante).
-- Supresión (RGPD): CONSERVAR. Es el respaldo de un cobro (como `recibos`): importe,
-- recibo y fechas; el comprobante vive en un bucket privado y caduca con él.

alter table public.studios add column if not exists transferencia_alias text;
alter table public.studios add column if not exists transferencia_cbu text;
alter table public.studios add column if not exists transferencia_titular text;
alter table public.studios add column if not exists transferencia_banco text;

alter table public.studios drop constraint if exists studios_transferencia_cbu_valido;
alter table public.studios add constraint studios_transferencia_cbu_valido
  check (transferencia_cbu is null or transferencia_cbu ~ '^[0-9]{22}$');
alter table public.studios drop constraint if exists studios_transferencia_alias_valido;
alter table public.studios add constraint studios_transferencia_alias_valido
  check (transferencia_alias is null or transferencia_alias ~ '^[A-Za-z0-9.\-]{6,20}$');

comment on column public.studios.transferencia_alias is
  'Alias de la cuenta del estudio para que las alumnas paguen por transferencia. Lo escribe solo /api/estudio/transferencia.';
comment on column public.studios.transferencia_cbu is
  'CBU o CVU (22 dígitos) de la cuenta del estudio para pagos por transferencia. Lo escribe solo /api/estudio/transferencia.';

create table if not exists public.transferencias_avisadas (
  id                  text primary key,
  studio_id           text not null references public.studios(id) on delete cascade,
  socio_id            text not null,
  recibo_id           text not null,
  importe             numeric(12, 2) not null check (importe > 0),
  -- Ruta en el bucket `comprobantes-transferencia` (`<studio_id>/<id>.<ext>`). Opcional.
  comprobante_path    text,
  nota                text check (nota is null or char_length(nota) <= 300),
  estado              text not null default 'PENDIENTE'
                      check (estado in ('PENDIENTE', 'CONFIRMADA', 'RECHAZADA', 'ANULADA')),
  motivo_rechazo      text check (motivo_rechazo is null or char_length(motivo_rechazo) <= 300),
  creado_en           timestamptz not null default now(),
  resuelto_en         timestamptz,
  resuelto_por        uuid,
  resuelto_por_nombre text
);

-- Un solo aviso vivo por recibo: dos «ya transferí» seguidos no son dos pagos.
create unique index if not exists transferencias_avisadas_una_viva
  on public.transferencias_avisadas (recibo_id) where estado = 'PENDIENTE';
create index if not exists transferencias_avisadas_pendientes
  on public.transferencias_avisadas (studio_id, creado_en) where estado = 'PENDIENTE';
create index if not exists transferencias_avisadas_socia
  on public.transferencias_avisadas (studio_id, socio_id);

alter table public.transferencias_avisadas enable row level security;
revoke all on table public.transferencias_avisadas from public, anon, authenticated;
grant select, insert, update on table public.transferencias_avisadas to service_role;

drop policy if exists exige_doble_factor on public.transferencias_avisadas;
create policy exige_doble_factor on public.transferencias_avisadas as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));

comment on table public.transferencias_avisadas is
  'Avisos de pago por transferencia de las alumnas («ya transferí»), hasta que el mostrador los confirma o rechaza. Solo service_role.';

-- Bucket PRIVADO de los comprobantes. Nadie lee ni escribe directo: sube la ruta de
-- la alumna (`/api/public/transferencia`) y lee la del panel, con URL firmada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprobantes-transferencia',
  'comprobantes-transferencia',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

drop policy if exists comprobantes_transferencia_service_role on storage.objects;
create policy comprobantes_transferencia_service_role on storage.objects
  for all to service_role
  using (bucket_id = 'comprobantes-transferencia')
  with check (bucket_id = 'comprobantes-transferencia');

-- ── 2. Apto físico ───────────────────────────────────────────────────────────
-- Hasta cuándo vale el apto físico (certificado médico) de cada alumna. Lo carga el
-- mostrador en su ficha. Con la fecha, la ficha avisa si está vencido o por vencer y
-- el cron diario `apto-fisico` le avisa a ella y al estudio 15 días antes y el día
-- que vence. NULL = sin cargar (no se avisa nada). Es solo una fecha: no guarda
-- ningún dato clínico (el certificado, si lo suben, va a sus Documentos).
--
-- ⚠️ `authenticated` lee y escribe `socios` por lista de columnas: una columna nueva
-- necesita los TRES grants (ver 20260925101929_socios_genero_select.sql).
alter table public.socios add column if not exists apto_fisico_vence date;
comment on column public.socios.apto_fisico_vence is
  'Último día en que vale el apto físico de la alumna. NULL = sin cargar. Lo avisa el cron apto-fisico.';

grant select (apto_fisico_vence) on public.socios to authenticated;
grant insert (apto_fisico_vence) on public.socios to authenticated;
grant update (apto_fisico_vence) on public.socios to authenticated;

create index if not exists socios_apto_fisico_vence
  on public.socios (apto_fisico_vence) where apto_fisico_vence is not null and borrado_en is null;
