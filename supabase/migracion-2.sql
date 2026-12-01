-- Ejecuta esto en Supabase > SQL Editor

-- 1) Pagos verificados
alter table payments add column if not exists verified boolean not null default false;
drop policy if exists "payments verificar" on payments;
create policy "payments verificar" on payments for update using (is_admin());

-- 2) Las empleadas no pueden eliminar pedidos cuando los encargos están pausados
drop policy if exists "orders borrar" on orders;
create policy "orders borrar" on orders for delete using (
  is_admin() or (employee_id = auth.uid() and (select orders_open from settings where id = 1))
);
