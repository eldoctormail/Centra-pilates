-- Autoalojado: la cuota de mantenimiento de una pausa de membresía
-- (20261207180516_pausas_membresia) venía topada en 1000, pensada para euros.
-- En pesos eso no alcanza: se sube al máximo de la columna, numeric(8,2).
-- El tope de la app está en lib/pausas/reglas.ts (CUOTA_MAX): 1000 solo con EUR.

alter table public.pausas_membresia drop constraint if exists pausas_membresia_cuota_check;
alter table public.pausas_membresia add constraint pausas_membresia_cuota_check
  check (cuota_mensual is null or cuota_mensual between 1 and 999999.99);

alter table public.studios drop constraint if exists studios_pausa_cuota_mensual_check;
alter table public.studios add constraint studios_pausa_cuota_mensual_check
  check (pausa_cuota_mensual is null or pausa_cuota_mensual between 1 and 999999.99);

-- Las dos funciones que validan la cuota antes de escribir. Se reescriben desde
-- su definición actual (como 20261201230000_mensajes_base_voseo), así que no
-- pisan nada de lo que otra migración les haya cambiado; los permisos se
-- conservan porque CREATE OR REPLACE con la misma firma no los toca.
do $$
declare
  r record;
begin
  for r in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('crear_pausa_membresia', 'modificar_pausa_membresia')
      and p.prosrc like '%p_cuota > 1000)%'
  loop
    execute replace(pg_get_functiondef(r.oid), 'p_cuota > 1000)', 'p_cuota > 999999.99)');
  end loop;
end $$;
