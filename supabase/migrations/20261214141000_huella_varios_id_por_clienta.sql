-- Lector de huellas: una clienta puede tener un ID distinto en cada lector.
--
-- Cada lector ZKTeco numera a sus usuarios por su cuenta: con dos lectores en el
-- estudio, la misma alumna puede ser el 7 en uno y el 12 en el otro. La regla
-- «un ID por clienta» (huella_vinculos_una_por_clienta, de 20261208150000)
-- obligaba a elegir uno, y las marcaciones del otro lector quedaban «sin
-- vincular» (revisión del 14-dic-2026). Se quita: ahora se vinculan los dos.
-- El ID sigue siendo único en el estudio (clave primaria studio_id, pin): un
-- mismo número no puede ser de dos personas, así que en cada lector conviene
-- darle a cada alumna un número que no use otra en los demás.
alter table public.huella_vinculos drop constraint if exists huella_vinculos_una_por_clienta;

-- La unicidad daba también el índice que usan anonimizar_socio y la ficha.
create index if not exists huella_vinculos_socio_idx on public.huella_vinculos (studio_id, socio_id);

comment on table public.huella_vinculos is
  'Qué ID del lector de huellas es qué clienta (uno o varios: uno por lector). La huella vive solo en el lector. Solo service_role.';
