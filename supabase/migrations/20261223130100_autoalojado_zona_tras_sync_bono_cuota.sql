-- Autoalojado: vuelve a pasar a 'America/Argentina/Buenos_Aires' lo que las
-- migraciones nuevas del repo original escribieron con 'Europe/Madrid'
-- (20261222260000_resenas_saas_invitacion y 20261223110000_bono_cuando_la_cuota_no_paga:
-- el último día de una cuota con baja y los días con reservas se contaban en Madrid).
--
-- Es el mismo bloque 1 de 20261122000000_autoalojado_zona_y_url, idempotente:
-- si no queda nada con Madrid, no hace nada. Cada vez que una sincronización
-- con el original traiga una migración con la zona escrita a mano, se agrega
-- una copia de esta al final.
-- ── 1) Zona horaria ─────────────────────────────────────────────────────────

do $$
declare
  v_vieja constant text := 'Europe/Madrid';
  v_nueva constant text := 'America/Argentina/Buenos_Aires';
  r record;
  v_def text;
begin
  -- Funciones y procedimientos (cuerpo y defaults de parámetros).
  for r in
    select p.oid, p.oid::regprocedure as firma
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname not in ('pg_catalog', 'information_schema')
      and n.nspname not like 'pg_toast%'
      and p.prokind in ('f', 'p')
      -- Las de extensiones no se tocan.
      and not exists (select 1 from pg_depend d
                      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
      and (p.prosrc like '%' || v_vieja || '%'
           or pg_get_function_arguments(p.oid) like '%' || v_vieja || '%')
  loop
    v_def := replace(pg_get_functiondef(r.oid), v_vieja, v_nueva);
    execute v_def;
    raise notice 'zona horaria: función %', r.firma;
  end loop;

  -- Vistas.
  for r in
    select c.oid, n.nspname, c.relname, c.reloptions
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind = 'v'
      and n.nspname not in ('pg_catalog', 'information_schema')
      and pg_get_viewdef(c.oid) like '%' || v_vieja || '%'
  loop
    -- Se repiten sus opciones (security_invoker, etc.) para no perderlas.
    execute format('create or replace view %I.%I %s as %s',
                   r.nspname, r.relname,
                   case when r.reloptions is null then ''
                        else 'with (' || array_to_string(r.reloptions, ', ') || ')' end,
                   replace(pg_get_viewdef(r.oid), v_vieja, v_nueva));
    raise notice 'zona horaria: vista %.%', r.nspname, r.relname;
  end loop;

  -- Políticas RLS.
  for r in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where coalesce(qual, '') like '%' || v_vieja || '%'
       or coalesce(with_check, '') like '%' || v_vieja || '%'
  loop
    if r.qual is not null then
      execute format('alter policy %I on %I.%I using (%s)',
                     r.policyname, r.schemaname, r.tablename,
                     replace(r.qual, v_vieja, v_nueva));
    end if;
    if r.with_check is not null then
      execute format('alter policy %I on %I.%I with check (%s)',
                     r.policyname, r.schemaname, r.tablename,
                     replace(r.with_check, v_vieja, v_nueva));
    end if;
    raise notice 'zona horaria: política % en %.%', r.policyname, r.schemaname, r.tablename;
  end loop;

  -- Defaults de columnas que tengan la zona escrita (studios.zona_horaria y
  -- cualquier otra).
  for r in
    select n.nspname, c.relname, a.attname, pg_get_expr(d.adbin, d.adrelid) as expr
    from pg_attrdef d
    join pg_class c on c.oid = d.adrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
    where n.nspname not in ('pg_catalog', 'information_schema')
      and pg_get_expr(d.adbin, d.adrelid) like '%' || v_vieja || '%'
  loop
    execute format('alter table %I.%I alter column %I set default %s',
                   r.nspname, r.relname, r.attname,
                   replace(r.expr, v_vieja, v_nueva));
    raise notice 'zona horaria: default de %.%.%', r.nspname, r.relname, r.attname;
  end loop;

  -- Comandos de pg_cron.
  if to_regclass('cron.job') is not null then
    for r in select jobid, jobname, command from cron.job where command like '%' || v_vieja || '%'
    loop
      perform cron.alter_job(r.jobid, command := replace(r.command, v_vieja, v_nueva));
      raise notice 'zona horaria: trabajo pg_cron %', r.jobname;
    end loop;
  end if;
end $$;

