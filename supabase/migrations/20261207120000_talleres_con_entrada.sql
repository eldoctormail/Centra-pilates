-- Talleres y eventos con entrada (fork Argentina, 7-dic-2026).
--
-- Un taller es un tipo de clase cuyo id empieza por `tll-` (contrato, mismo
-- criterio que `res-pf-`; ver lib/tipos-clase/taller.ts). Lo cubre SOLO un plan
-- que lo nombre en `plan_tipos_clase` (su entrada o un pack de talleres): una
-- cuota o un pack «para todas las clases» no. Toda la cobertura de SQL
-- (`socio_tiene_entitlement_activo`, `elegir_bono_consumible`, `evaluar_reserva`,
-- `reservar_plaza`…) pasa por `plan_cubre_tipo_clase`, así que basta con esta.
--
-- Misma firma (2 argumentos): `create or replace` conserva los grants.
create or replace function public.plan_cubre_tipo_clase(p_plan_id text, p_tipo_clase_id text)
returns boolean
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select case
    -- Sin clase concreta delante se responde por el plan.
    when p_tipo_clase_id is null then true
    -- Un taller: solo un plan que lo nombre.
    when p_tipo_clase_id like 'tll-%' then exists (
      select 1 from plan_tipos_clase pt
       where pt.plan_id = p_plan_id and pt.tipo_clase_id = p_tipo_clase_id
    )
    -- Sin filas en `plan_tipos_clase`, el plan cubre todas las demás clases.
    else not exists (select 1 from plan_tipos_clase pt where pt.plan_id = p_plan_id)
      or exists (
        select 1 from plan_tipos_clase pt
         where pt.plan_id = p_plan_id and pt.tipo_clase_id = p_tipo_clase_id
      )
  end;
$$;

comment on function public.plan_cubre_tipo_clase(text, text) is
  'Si un plan cubre un tipo de clase. Un taller (id tll-) solo lo cubre un plan que lo nombre; sin filas en plan_tipos_clase = cubre todas las demás; sin tipo de clase = se responde por el plan. Gemela de cubrePorLista (lib/tipos-clase/taller.ts).';

-- Un taller siempre exige su entrada para reservar: si no, con el ajuste del
-- estudio en «no exigir plan», cualquiera se anotaría gratis.
alter table public.tipos_clase
  add constraint tipos_clase_taller_exige_plan
  check (id not like 'tll-%' or coalesce(reserva_exigir_plan, false));
