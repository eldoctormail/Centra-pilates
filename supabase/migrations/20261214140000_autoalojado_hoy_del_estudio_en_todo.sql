-- Autoalojado (Argentina): «hoy» es el día del ESTUDIO en toda la base, no el
-- de UTC.
--
-- Sigue a 20261214120000_autoalojado_hoy_del_estudio_en_bonos, que lo hizo en
-- las cuatro funciones de reservas. Quedaban otras con `current_date`, que en
-- una base en UTC es mañana desde las 21:00 de Argentina (UTC−3):
--   · créditos: `saldo_vivo` (un crédito que caduca hoy dejaba de contar a las
--     21:00), `caduca_creditos`, `ampliar_caducidades`, el mes y la semana de
--     `otorgar_credito_disparador`;
--   · plazas fijas: `cuota_cubre_plaza_fija`, `plazas_fijas_sin_materializar`,
--     `plaza_fija_hueco_para_volver` (una cuota que vence hoy soltaba la plaza
--     fija a la noche);
--   · recuperaciones: `intentar_consumir_recuperacion_semanal`;
--   · el tope diario de `aprobar_recomendacion_autonoma`.
-- En Madrid (UTC+1/+2) `current_date` va por detrás del día local, por eso en el
-- original no se nota (revisión del 14-dic-2026).
--
-- En vez de una lista, se reemplaza `current_date` por `public.hoy_estudio()` en
-- todo lo que lo tenga: funciones de `public` (cuerpo y defaults), vistas,
-- políticas RLS y defaults de columnas. `hoy_estudio()` ya está en la zona de
-- Argentina (migraciones *_autoalojado_zona_*) y es la única que se deja, porque
-- ES la definición de «hoy». Va con el esquema delante (`public.`): `saldo_vivo`
-- corre con `search_path` vacío.
--
-- Mismo mecanismo que las *_autoalojado_zona_*: idempotente (sin `current_date`
-- no hace nada) y, cada vez que un sync con el original traiga `current_date`
-- nuevo, se agrega una copia de esta al final. Las funciones conservan firma y
-- grants; las vistas, sus opciones.

do $$
declare
  r record;
  v_patron constant text := '\mcurrent_date\M';
  v_nuevo constant text := 'public.hoy_estudio()';
begin
  if to_regprocedure('public.hoy_estudio()') is null then
    raise exception 'falta public.hoy_estudio(): aplicar antes 20261008165518';
  end if;

  -- Funciones y procedimientos de public (cuerpo y defaults de parámetros).
  for r in
    select p.oid, p.oid::regprocedure as firma
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind in ('f', 'p')
      and p.proname <> 'hoy_estudio'
      and not exists (select 1 from pg_depend d
                      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
      and (p.prosrc ~* v_patron or coalesce(pg_get_function_arguments(p.oid), '') ~* v_patron)
  loop
    execute regexp_replace(pg_get_functiondef(r.oid), v_patron, v_nuevo, 'gi');
    raise notice 'hoy del estudio: función %', r.firma;
  end loop;

  -- Vistas.
  for r in
    select c.oid, n.nspname, c.relname, c.reloptions
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind = 'v'
      and n.nspname = 'public'
      and pg_get_viewdef(c.oid) ~* v_patron
  loop
    execute format('create or replace view %I.%I %s as %s',
                   r.nspname, r.relname,
                   case when r.reloptions is null then ''
                        else 'with (' || array_to_string(r.reloptions, ', ') || ')' end,
                   regexp_replace(pg_get_viewdef(r.oid), v_patron, v_nuevo, 'gi'));
    raise notice 'hoy del estudio: vista %.%', r.nspname, r.relname;
  end loop;

  -- Políticas RLS.
  for r in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') ~* v_patron or coalesce(with_check, '') ~* v_patron)
  loop
    if r.qual is not null and r.qual ~* v_patron then
      execute format('alter policy %I on %I.%I using (%s)', r.policyname, r.schemaname, r.tablename,
                     regexp_replace(r.qual, v_patron, v_nuevo, 'gi'));
    end if;
    if r.with_check is not null and r.with_check ~* v_patron then
      execute format('alter policy %I on %I.%I with check (%s)', r.policyname, r.schemaname, r.tablename,
                     regexp_replace(r.with_check, v_patron, v_nuevo, 'gi'));
    end if;
    raise notice 'hoy del estudio: política % en %.%', r.policyname, r.schemaname, r.tablename;
  end loop;

  -- Defaults de columnas (`fecha date default current_date`).
  for r in
    select n.nspname, c.relname, a.attname, pg_get_expr(d.adbin, d.adrelid) as expr
    from pg_attrdef d
    join pg_class c on c.oid = d.adrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
    where n.nspname = 'public'
      and a.attgenerated = ''
      and pg_get_expr(d.adbin, d.adrelid) ~* v_patron
  loop
    execute format('alter table %I.%I alter column %I set default %s', r.nspname, r.relname, r.attname,
                   regexp_replace(r.expr, v_patron, v_nuevo, 'gi'));
    raise notice 'hoy del estudio: default de %.%.%', r.nspname, r.relname, r.attname;
  end loop;
end $$;
