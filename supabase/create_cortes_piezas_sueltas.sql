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

do $$ begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'cortes_piezas_sueltas' and policyname = 'auth'
  ) then
    create policy "auth" on cortes_piezas_sueltas for all using (auth.uid() is not null);
  end if;
end $$;
