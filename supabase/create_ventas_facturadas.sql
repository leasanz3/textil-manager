create table if not exists ventas_facturadas (
  id             bigserial primary key,
  fecha          date not null,
  cliente        text not null,
  total          numeric not null default 0,
  subtotal       numeric not null default 0,
  iva            numeric not null default 0,
  numero_factura text,
  notas          text,
  user_id        uuid,
  created_at     timestamptz default now()
);

alter table ventas_facturadas enable row level security;

drop policy if exists "vf_select" on ventas_facturadas;
drop policy if exists "vf_insert" on ventas_facturadas;
drop policy if exists "vf_delete" on ventas_facturadas;

create policy "vf_select" on ventas_facturadas for select using (user_id = auth.uid());
create policy "vf_insert" on ventas_facturadas for insert with check (user_id = auth.uid());
create policy "vf_delete" on ventas_facturadas for delete using (user_id = auth.uid());
