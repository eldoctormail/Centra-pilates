-- Autoalojado (Argentina): «hoy» es el día del ESTUDIO, no el de UTC, al elegir
-- y descontar el pack de una reserva.
--
-- `elegir_bono_consumible` y `socio_tiene_entitlement_activo` tienen
-- `p_hoy date default current_date`, y `reservar_plaza`, `evaluar_reserva`,
-- `resolver_reserva_pendiente`, `promocionar_siguiente_espera` y
-- `aceptar_oferta_lista_espera` llaman a la primera SIN pasar el día. La base
-- corre en UTC: en Argentina (UTC−3), de 21:00 a 23:59 `current_date` ya es
-- mañana. El último día de un pack, a esa hora, `evaluar_reserva` lo daba por
-- vigente (usa `hoy_estudio()`) pero `elegir_bono_consumible` no lo elegía: la
-- reserva se confirmaba SIN descontar ninguna clase (revisión del 14-dic-2026).
-- En Madrid (UTC+1/+2) `current_date` va por detrás del día local, por eso en el
-- original no se nota.
--
-- Se reemplaza `current_date` por `public.hoy_estudio()` (default y cuerpo) en
-- las cuatro funciones de reserva y bonos que lo usan. `hoy_estudio()` ya está
-- en la zona de Argentina (migraciones *_autoalojado_zona_*). Mismo mecanismo que
-- esas: se reescribe la definición vigente, así que sobrevive a cuerpos nuevos
-- que traiga un sync, pero si un sync vuelve a escribir alguna de estas
-- funciones con `current_date`, hay que agregar una copia de esta al final.
-- Idempotente: sin `current_date`, no hace nada. Misma firma: se conservan los
-- grants.

do $$
declare
  r record;
  v_def text;
begin
  for r in
    select p.oid, p.oid::regprocedure as firma
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('elegir_bono_consumible', 'socio_tiene_entitlement_activo',
                        'consumir_bono_interno', 'calcular_excede_limite_semanal')
  loop
    v_def := pg_get_functiondef(r.oid);
    if v_def ~* '\mcurrent_date\M' then
      execute regexp_replace(v_def, '\mcurrent_date\M', 'public.hoy_estudio()', 'gi');
      raise notice 'hoy del estudio: %', r.firma;
    end if;
  end loop;
end;
$$;
