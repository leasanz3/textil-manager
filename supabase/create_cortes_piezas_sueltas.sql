-- Piezas cortadas fuera de cualquier marcada, vinculadas a la sesión de corte
-- Ejecutar una vez en Supabase → SQL Editor (idempotente)

create table if not exists cortes_piezas_sueltas (
  id           uuid primary key default gen_random_uuid(),
  session_id   text not null,
  producto_id  bigint references productos,
  pieza_nombre text not null,
  talle        text not null,
  cantidad     numeric default 0,
  user_id      uuid,
  created_at   timestamptz default now()
);

alter table cortes_piezas_sueltas enable row level security;

drop policy if exists "auth"       on cortes_piezas_sueltas;
drop policy if exists "cps_select" on cortes_piezas_sueltas;
drop policy if exists "cps_insert" on cortes_piezas_sueltas;
drop policy if exists "cps_delete" on cortes_piezas_sueltas;

create policy "cps_select" on cortes_piezas_sueltas
  for select using (user_id = auth.uid());
create policy "cps_insert" on cortes_piezas_sueltas
  for insert with check (user_id = auth.uid());
create policy "cps_delete" on cortes_piezas_sueltas
  for delete using (user_id = auth.uid());
