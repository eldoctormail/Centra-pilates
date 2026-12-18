-- Cobrar en la Caja con el QR de Mercado Pago (fork de Argentina, 18-dic-2026).
--
-- La Caja crea una order QR en la cuenta de Mercado Pago del estudio, enseña el
-- código y espera a que Mercado Pago diga que se cobró (lib/mercadopago/qr-caja.ts,
-- lib/pos/terminal-mercadopago.ts). La venta nace PENDIENTE_PAGO como las del
-- datáfono y solo pasa a PAGADA por `confirmar_pago_venta_pos`.
--
-- 1. Método nuevo 'MERCADOPAGO' en las ventas de la Caja y en su libro
--    (`movimientos_caja`). Los recibos ya lo admitían (20261122020000).
-- 2. `studios.mp_qr_caja`: el `external_id` de la caja (POS) de Mercado Pago a la
--    que se cuelgan las orders. NULL = el QR está apagado. Lo escribe
--    /api/mercadopago/configuracion (solo la propietaria).
--
-- Compatible hacia atrás: solo amplía los CHECK y añade una columna nullable.

alter table public.ventas_pos drop constraint if exists ventas_pos_metodo_pago_check;
alter table public.ventas_pos add constraint ventas_pos_metodo_pago_check
  check (metodo_pago = any (array['EFECTIVO', 'TARJETA', 'BIZUM', 'TRANSFERENCIA', 'DATAFONO', 'MERCADOPAGO']));

alter table public.movimientos_caja drop constraint if exists movimientos_caja_metodo_pago_check;
alter table public.movimientos_caja add constraint movimientos_caja_metodo_pago_check
  check (metodo_pago in ('EFECTIVO', 'TARJETA', 'BIZUM', 'TRANSFERENCIA', 'DATAFONO', 'MERCADOPAGO', 'OTRO'));

alter table public.studios add column if not exists mp_qr_caja text;

alter table public.studios drop constraint if exists studios_mp_qr_caja_valida;
alter table public.studios add constraint studios_mp_qr_caja_valida
  check (mp_qr_caja is null or mp_qr_caja ~ '^[A-Za-z0-9]{1,40}$');

comment on column public.studios.mp_qr_caja is
  'external_id de la caja (POS) de Mercado Pago para cobrar con QR en la Caja. NULL = apagado. Lo escribe /api/mercadopago/configuracion.';

-- Las ventas con QR que siguen esperando (las repasa el cron mp-qr-caja).
create index if not exists ventas_pos_qr_mp_en_vuelo
  on public.ventas_pos (studio_id, realizada_en)
  where estado = 'PENDIENTE_PAGO' and stripe_payment_intent_id like 'mp:%';
