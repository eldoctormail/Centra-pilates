-- Los pocos textos que la BASE le enseña a alguien, al voseo rioplatense
-- (el resto del producto ya pasó con scripts/voseo/aplicar-voseo.mjs, que no
-- toca supabase/migrations). Son tres mensajes de funciones y unas filas de
-- datos: las novedades de la versión y las alertas de cupo ya creadas.
--
-- Las funciones se reescriben desde su definición VIGENTE
-- (pg_get_functiondef), no desde el fichero que la creó: varias se
-- redefinieron después y copiar una versión vieja la rompería. CREATE OR
-- REPLACE con la misma firma conserva dueño y permisos.

do $$
declare
  pares constant text[][] := array[
    ['No tienes permiso para cambiar etiquetas', 'No tenés permiso para cambiar etiquetas'],
    ['Reintenta en unos segundos.', 'Reintentá en unos segundos.'],
    ['revisa el cupo de la etapa.', 'revisá el cupo de la etapa.']
  ];
  f record;
  def text;
  nueva text;
  i int;
begin
  for f in
    select p.oid
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
       and (p.prosrc like '%No tienes permiso para cambiar etiquetas%'
         or p.prosrc like '%Reintenta en unos segundos.%'
         or p.prosrc like '%revisa el cupo de la etapa.%')
  loop
    def := pg_get_functiondef(f.oid);
    nueva := def;
    for i in 1 .. array_length(pares, 1) loop
      nueva := replace(nueva, pares[i][1], pares[i][2]);
    end loop;
    if nueva <> def then
      execute nueva;
    end if;
  end loop;
end
$$;

update public.changelog_cambios
   set texto = replace(replace(replace(texto,
         'Si añades el panel a la pantalla de inicio de tu móvil', 'Si agregás el panel a la pantalla de inicio de tu celular'),
         'en el móvil', 'en el celular'),
         'Ahora puedes exigir', 'Ahora podés exigir')
 where texto like '%móvil%' or texto like 'Ahora puedes exigir%';

update public.alertas_opening
   set descripcion = replace(descripcion, 'revisa el cupo de la etapa.', 'revisá el cupo de la etapa.')
 where descripcion like '%revisa el cupo de la etapa.%';
