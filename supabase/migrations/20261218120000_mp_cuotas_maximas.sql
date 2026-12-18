-- Cuotas con tarjeta en Mercado Pago (fork de Argentina, 18-dic-2026).
--
-- `studios.mp_cuotas_max`: hasta cuántas cuotas ofrece el estudio al pagar con
-- tarjeta de crédito en el Checkout de Mercado Pago (packs, cuotas, recibos,
-- tarjetas regalo). NULL = lo que ofrezca Mercado Pago (de serie, como hasta
-- ahora); 1 = un solo pago. El interés de cada cuota lo paga la alumna, salvo que
-- el estudio haya activado «cuotas sin interés» en su cuenta de Mercado Pago.
-- Lo escribe /api/mercadopago/configuracion; lo leen las rutas que crean la
-- preferencia (lib/mercadopago/cuotas.ts).

alter table public.studios add column if not exists mp_cuotas_max smallint;

alter table public.studios drop constraint if exists studios_mp_cuotas_max_valida;
alter table public.studios add constraint studios_mp_cuotas_max_valida
  check (mp_cuotas_max is null or mp_cuotas_max in (1, 3, 6, 9, 12));

comment on column public.studios.mp_cuotas_max is
  'Máximo de cuotas con tarjeta en el Checkout de Mercado Pago (NULL = lo que ofrezca Mercado Pago; 1 = un pago). Lo escribe /api/mercadopago/configuracion.';
