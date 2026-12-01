-- Ejecuta todo esto en Supabase > SQL Editor

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  email text not null,
  phone text,
  role text not null default 'employee' check (role in ('admin','employee')),
  created_at timestamptz default now()
);

create table settings (
  id int primary key default 1 check (id = 1),
  orders_open boolean not null default true
);
insert into settings default values;

create table orders (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  size text not null,
  color text not null,
  price numeric(10,2) not null,
  deposit numeric(10,2) not null default 0,
  paid boolean not null default false,
  created_at timestamptz default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  employee_id uuid not null references profiles(id) on delete cascade,
  reference text not null,
  amount numeric(10,2) not null,
  created_at timestamptz default now()
);

create or replace function is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

alter table profiles enable row level security;
alter table settings enable row level security;
alter table orders   enable row level security;
alter table payments enable row level security;

create policy "profiles ver"      on profiles for select using (id = auth.uid() or is_admin());
create policy "profiles insertar" on profiles for insert with check (is_admin());
create policy "profiles editar"   on profiles for update using (is_admin());
create policy "profiles borrar"   on profiles for delete using (is_admin());

create policy "settings ver"    on settings for select to authenticated using (true);
create policy "settings editar" on settings for update using (is_admin());

create policy "orders ver"      on orders for select using (employee_id = auth.uid() or is_admin());
create policy "orders crear"    on orders for insert with check (
  employee_id = auth.uid() and (select orders_open from settings where id = 1));
create policy "orders editar"   on orders for update using (employee_id = auth.uid() or is_admin());
create policy "orders borrar"   on orders for delete using (employee_id = auth.uid() or is_admin());

create policy "payments ver"    on payments for select using (employee_id = auth.uid() or is_admin());
create policy "payments crear"  on payments for insert with check (employee_id = auth.uid());

-- Eliminar empleada (borra también su usuario de acceso y sus pedidos)
create or replace function delete_employee(uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'No autorizado'; end if;
  if uid = auth.uid() then raise exception 'No puedes eliminarte'; end if;
  delete from auth.users where id = uid;
end $$;

-- DESPUÉS de crear tu usuario admin en Authentication > Users, ejecuta (con tu correo):
-- insert into profiles (id, name, email, role)
-- select id, 'Admin MAR', email, 'admin' from auth.users where email = 'TU_CORREO';
