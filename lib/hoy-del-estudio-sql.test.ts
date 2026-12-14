// En una base en UTC, `current_date` es mañana desde las 21:00 de Argentina. Las migraciones *_autoalojado_hoy_del_estudio_*
// lo pasan a `public.hoy_estudio()` en funciones, vistas, políticas y defaults (revisión del 14-dic-2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sql = readFileSync(
  join(import.meta.dirname, '../supabase/migrations/20261214140000_autoalojado_hoy_del_estudio_en_todo.sql'), 'utf8');

test('reemplaza current_date por public.hoy_estudio() con el esquema delante (saldo_vivo corre sin search_path)', () => {
  assert.match(sql, /v_nuevo constant text := 'public\.hoy_estudio\(\)'/);
  assert.match(sql, /'\\mcurrent_date\\M'/);
});

test('no toca hoy_estudio() (es la definición de «hoy») y cubre funciones, vistas, políticas y defaults', () => {
  assert.match(sql, /p\.proname <> 'hoy_estudio'/);
  assert.match(sql, /create or replace view/);
  assert.match(sql, /alter policy %I on %I\.%I using/);
  assert.match(sql, /alter table %I\.%I alter column %I set default/);
});
