-- Centra: el original cambió 20261213231414 (política de nombres de usuario) DESPUÉS de que nuestros servidores
-- la aplicaran: ahora pasa a minúsculas los nombres generados al principio («LunaVeloz482») en vez de dejarlos en
-- revisión. Donde ya corrió la versión vieja, esto hace lo mismo; en una base nueva no cambia nada.
-- Sin el trigger, como en el original: con él, el cambio contaría como elección del cliente.
alter table public.nombres_usuario disable trigger nombres_usuario_limitar_cambios;
update public.nombres_usuario set nombre = lower(nombre)
where (nombre collate "C") ~ '^[A-Za-z0-9]{3,20}$' and nombre <> lower(nombre);
alter table public.nombres_usuario enable trigger nombres_usuario_limitar_cambios;
-- Recalcula `estado`. No altera nombre, elegido ni cambios.
update public.nombres_usuario set nombre = nombre where estado = 'pending_review';
