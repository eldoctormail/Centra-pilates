-- Débito automático de la cuota con Mercado Pago (fork de Argentina, 5-dic-2026).
--
-- La alumna autoriza en Mercado Pago una suscripción (preapproval) en la cuenta
-- de SU estudio, y Mercado Pago le cobra la cuota cada mes. Una fila por
-- preapproval: de qué cuota es, en qué estado la tiene Mercado Pago (se relee
-- siempre de su API, nunca del aviso) y por cuánto cobra. Lo escribe solo el
-- servidor (`lib/mercadopago/debito-cuota*.ts`); el cobro de cada mes da por
-- cobrado el recibo de renovación con `confirmarCobroRecibo`, como cualquier
-- pago de Mercado Pago.
--
-- `studios.debito_cuota_mp`: el estudio lo ofrece o no (de serie, no). Para
-- ofrecerlo tiene que recibir los avisos de «Planes y suscripciones» en su
-- aplicación de Mercado Pago.
--
-- Solo service_role.

-- Supresión (RGPD): CONSERVAR. Sin datos personales (el correo del pagador vive
-- en Mercado Pago): es el respaldo de los cobros que hizo. Al suprimir a la
-- alumna, el barrido cancela su preapproval (lib/socios/supresion-clasificacion.ts).

create table if not exists public.debitos_cuota (
  preapproval_id   text primary key,
  studio_id        text not null references public.studios(id) on delete cascade,
  socio_id         text not null,
  suscripcion_id   text not null,
  -- pending | authorized | paused | cancelled (los de Mercado Pago)
  estado           text not null default 'pending' check (estado in ('pending', 'authorized', 'paused', 'cancelled')),
  importe          numeric(12, 2) not null check (importe > 0),
  moneda           text not null,
  frecuencia_meses integer not null default 1 check (frecuencia_meses between 1 and 12),
  url_autorizar    text,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

create index if not exists debitos_cuota_vivos on public.debitos_cuota (studio_id, suscripcion_id) where estado in ('pending', 'authorized', 'paused');
create index if not exists debitos_cuota_socia on public.debitos_cuota (studio_id, socio_id);

alter table public.debitos_cuota enable row level security;
revoke all on table public.debitos_cuota from public, anon, authenticated;
grant select, insert, update on table public.debitos_cuota to service_role;

drop policy if exists exige_doble_factor on public.debitos_cuota;
create policy exige_doble_factor on public.debitos_cuota as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));

comment on table public.debitos_cuota is
  'Débito automático de la cuota con Mercado Pago (preapproval en la cuenta del estudio). Solo service_role.';

alter table public.studios add column if not exists debito_cuota_mp boolean not null default false;
comment on column public.studios.debito_cuota_mp is
  'El estudio ofrece el débito automático de la cuota con Mercado Pago a sus alumnas. Lo escribe /api/mercadopago/configuracion.';
