-- Centra: pone al día la base de quien YA había aplicado 20261221100000_whatsapp_reservas.sql.
--
-- En el original esa migración nunca se aplicó en producción, así que la cambiaron en el mismo fichero (#3366). En un
-- servidor de Centra ya está anotada como aplicada y no se vuelve a correr: sin esto faltarían las columnas `fichas_numero`,
-- `vista_en` y `grupo` y la tabla del cupo mensual, y el chat de WhatsApp fallaría. En una base nueva no cambia nada: todo es
-- idempotente y deja lo mismo que la migración de arriba.

set local lock_timeout = '5s';

alter table public.whatsapp_identidades add column if not exists fichas_numero text[];
alter table public.whatsapp_identidades add column if not exists vista_en timestamptz not null default now();
alter table public.whatsapp_identidades drop constraint if exists whatsapp_identidades_origen_check;
alter table public.whatsapp_identidades add constraint whatsapp_identidades_origen_check
  check (origen in ('telefono-unico', 'vinculacion', 'aprendido'));
alter table public.whatsapp_conversaciones add column if not exists grupo uuid not null default gen_random_uuid();

-- ── Mensajes de servicio entregados (cupo mensual por número) ────────────────────────────────────
-- Una fila por mensaje: el mismo aviso repetido no suma. Sin texto; el id de Meta puede llevar codificado el número.
create table if not exists public.whatsapp_servicio_entregados (
  studio_id  text not null references public.studios(id) on delete cascade,
  wamid      text not null check (length(wamid) between 1 and 200),
  numero_id  text not null,
  mes        text not null check (mes ~ '^[0-9]{4}-[0-9]{2}$'),
  creado_en  timestamptz not null default now(),
  primary key (studio_id, wamid)
);
create index if not exists whatsapp_servicio_por_mes on public.whatsapp_servicio_entregados (studio_id, numero_id, mes);

alter table public.whatsapp_servicio_entregados enable row level security;
drop policy if exists exige_doble_factor on public.whatsapp_servicio_entregados;
create policy exige_doble_factor on public.whatsapp_servicio_entregados as restrictive for all to authenticated
  using ((select public.nivel_acceso_suficiente())) with check ((select public.nivel_acceso_suficiente()));
revoke all on table public.whatsapp_servicio_entregados from public, anon, authenticated;
grant all on table public.whatsapp_servicio_entregados to service_role;

create or replace function public.consumir_vinculacion_whatsapp(
  p_token_hash text, p_studio_id text, p_socio_id text
) returns text
language plpgsql security definer set search_path = public, pg_temp
as $function$
declare v record; v_existente text;
begin
  select * into v from public.whatsapp_vinculaciones where token_hash = p_token_hash for update;
  if not found then return 'NO_EXISTE'; end if;
  if v.studio_id <> p_studio_id then return 'FICHA_OTRO_ESTUDIO'; end if;
  if v.usada_en is not null then return 'USADA'; end if;
  if v.expira_en <= now() then return 'CADUCADA'; end if;
  if not exists (select 1 from public.socios where id = p_socio_id and studio_id = p_studio_id and borrado_en is null) then
    return 'FICHA_OTRO_ESTUDIO';
  end if;
  -- Un BSUID es de la persona: lo que OTRA ficha confirmó no se toca. Un teléfono cambia de manos: vale la última confirmación
  -- (quien la hace tiene ese chat y entra con su cuenta); si no, quien hereda un número no podría vincularse nunca.
  select socio_id into v_existente from public.whatsapp_identidades
   where studio_id = p_studio_id and contacto_ref = v.contacto_ref and origen = 'vinculacion' and contacto_ref like 'bsuid:%';
  if v_existente is not null and v_existente <> p_socio_id then return 'CONTACTO_YA_VINCULADO'; end if;
  insert into public.whatsapp_identidades (studio_id, contacto_ref, socio_id, origen)
  values (p_studio_id, v.contacto_ref, p_socio_id, 'vinculacion')
  on conflict (studio_id, contacto_ref) do update set socio_id = excluded.socio_id, origen = 'vinculacion', fichas_numero = null, vista_en = now(), creada_en = now()
    where whatsapp_identidades.origen <> 'vinculacion' or whatsapp_identidades.socio_id = excluded.socio_id
       or whatsapp_identidades.contacto_ref like 'tel:%';
  -- Otra petición confirmó ese contacto para otra ficha entre la comprobación y aquí.
  if not found then return 'CONTACTO_YA_VINCULADO'; end if;
  update public.whatsapp_vinculaciones set usada_en = now() where id = v.id;
  return 'OK';
end;
$function$;

create or replace function public.purgar_whatsapp_reservas() returns integer
language plpgsql security definer set search_path = public, pg_temp
as $function$
declare n integer := 0; k integer;
begin
  delete from public.whatsapp_vinculaciones where expira_en < now() - interval '30 days'; get diagnostics k = row_count; n := n + k;
  -- Una conversación pausada NO se purga: borrarla devolvería el bot a un chat que atiende una persona.
  delete from public.whatsapp_conversaciones
   where actualizada_en < now() - interval '30 days' and (humano_hasta is null or humano_hasta <= now()); get diagnostics k = row_count; n := n + k;
  delete from public.whatsapp_salidas where actualizada_en < now() - interval '30 days' and estado <> 'INCIERTO'; get diagnostics k = row_count; n := n + k;
  delete from public.whatsapp_salidas where actualizada_en < now() - interval '100 days'; get diagnostics k = row_count; n := n + k;
  delete from public.whatsapp_enlaces_pago where expira_en < now() - interval '100 days'; get diagnostics k = row_count; n := n + k;
  delete from public.whatsapp_servicio_entregados where creado_en < now() - interval '100 days'; get diagnostics k = row_count; n := n + k;
  return n;
end;
$function$;

create or replace function public.whatsapp_olvidar_socio() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $function$
begin
  if tg_op = 'UPDATE' and not (
    (old.borrado_en is null and new.borrado_en is not null)
    or (new.email like 'borrado+%@anon.invalid' and new.email is distinct from old.email)
  ) then
    return null;
  end if;
  -- Todo el grupo: la otra referencia de la misma persona puede no estar vinculada.
  delete from public.whatsapp_conversaciones c
   where c.studio_id = old.studio_id and c.grupo in (
     select x.grupo from public.whatsapp_conversaciones x join public.whatsapp_identidades i
       on i.studio_id = x.studio_id and i.contacto_ref = x.contacto_ref
      where i.studio_id = old.studio_id and i.socio_id = old.id);
  delete from public.whatsapp_identidades where studio_id = old.studio_id and socio_id = old.id;
  delete from public.whatsapp_enlaces_pago where studio_id = old.studio_id and socio_id = old.id;
  return null;
end;
$function$;

revoke all on function public.consumir_vinculacion_whatsapp(text, text, text) from public, anon, authenticated;
revoke all on function public.purgar_whatsapp_reservas() from public, anon, authenticated;
revoke all on function public.whatsapp_olvidar_socio() from public, anon, authenticated;
grant execute on function public.consumir_vinculacion_whatsapp(text, text, text) to service_role;
grant execute on function public.purgar_whatsapp_reservas() to service_role;
grant execute on function public.whatsapp_olvidar_socio() to service_role, postgres;

-- ── Retención ────────────────────────────────────────────────────────────────────────────────────
select cron.unschedule('whatsapp-purga') where exists (select 1 from cron.job where jobname = 'whatsapp-purga');
select cron.schedule('whatsapp-purga', '23 3 * * *', $$select public.purgar_whatsapp_reservas()$$);
