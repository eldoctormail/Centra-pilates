-- Pago por transferencia, segunda etapa (5-dic-2026): la alumna COMPRA un pack o una
-- cuota por transferencia desde su app, sin recibo previo.
--
-- Un aviso ahora es de UNA de dos cosas:
--   · un recibo que ya existía (`recibo_id`, la primera etapa), o
--   · una compra (`plan_id` + `compra`): lo que decidió el servidor al avisar
--     (`decidirCompraDePlan`: importe con código y prorrateo, matrícula, condiciones),
--     que el mostrador entrega tal cual al confirmar (`entregarPlanComprado`).
-- Al confirmar una compra, `recibo_entregado_id` apunta al recibo que se creó.
--
-- Supresión (RGPD): CONSERVAR (como la tabla, ver 20261205200000).

alter table public.transferencias_avisadas alter column recibo_id drop not null;
alter table public.transferencias_avisadas add column if not exists plan_id text;
alter table public.transferencias_avisadas add column if not exists compra jsonb;
alter table public.transferencias_avisadas add column if not exists recibo_entregado_id text;

alter table public.transferencias_avisadas drop constraint if exists transferencias_avisadas_recibo_o_compra;
alter table public.transferencias_avisadas add constraint transferencias_avisadas_recibo_o_compra
  check ((recibo_id is not null and plan_id is null and compra is null)
      or (recibo_id is null and plan_id is not null and compra is not null));

-- Una compra pendiente por alumna y plan: un doble toque no avisa dos veces.
create unique index if not exists transferencias_avisadas_una_compra_viva
  on public.transferencias_avisadas (studio_id, socio_id, plan_id)
  where estado = 'PENDIENTE' and plan_id is not null;

comment on column public.transferencias_avisadas.compra is
  'Compra decidida por el servidor al avisar (importe del plan, matrícula, código, condiciones, ciclo). Se entrega tal cual al confirmar.';
comment on column public.transferencias_avisadas.recibo_entregado_id is
  'Recibo cobrado que creó la entrega de la compra al confirmarla (rec-web-…).';
