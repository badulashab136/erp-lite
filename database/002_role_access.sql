-- Role-based access for ERP Lite. Replaces the company-wide policies from 001 with role rules.
-- Roles: admin, sales, warehouse, accountant. Each user only sees their own company.
-- Apply after the core schema (erp_lite_core).

create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

-- Numbering must work for every role that creates invoices, so it runs with owner rights.
-- It still only touches the caller's own company.
create or replace function public.next_document_number(p_company bigint, p_doc_type text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text;
  v_value  bigint;
begin
  if p_company is distinct from public.current_company_id() then
    raise exception 'Not allowed for this company';
  end if;

  update public.number_sequences
     set next_value = next_value + 1
   where company_id = p_company and doc_type = p_doc_type
   returning prefix, next_value - 1 into v_prefix, v_value;

  if not found then
    raise exception 'No number sequence for company % and type %', p_company, p_doc_type;
  end if;

  return v_prefix || lpad(v_value::text, 5, '0');
end;
$$;

-- Remove the company-wide policies from 001
drop policy if exists customers_company on public.customers;
drop policy if exists suppliers_company on public.suppliers;
drop policy if exists products_company on public.products;
drop policy if exists stock_movements_company on public.stock_movements;
drop policy if exists number_sequences_company on public.number_sequences;
drop policy if exists invoices_company on public.invoices;
drop policy if exists invoice_lines_company on public.invoice_lines;
drop policy if exists companies_own on public.companies;

-- Companies: everyone reads their own company; only admin changes it
create policy companies_read on public.companies for select to authenticated
  using (id = public.current_company_id());
create policy companies_admin_update on public.companies for update to authenticated
  using (id = public.current_company_id() and public.current_role_name() = 'admin')
  with check (id = public.current_company_id() and public.current_role_name() = 'admin');

-- Customers: admin, sales
create policy customers_rw on public.customers for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'sales'))
  with check (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'sales'));

-- Suppliers: admin, warehouse, accountant
create policy suppliers_rw on public.suppliers for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse', 'accountant'))
  with check (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse', 'accountant'));

-- Products: read for admin, warehouse, sales; write for admin, warehouse
create policy products_read on public.products for select to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse', 'sales'));
create policy products_write on public.products for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse'))
  with check (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse'));

-- Stock movements: admin, warehouse
create policy stock_movements_rw on public.stock_movements for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse'))
  with check (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'warehouse'));

-- Number sequences: admin only
create policy number_sequences_admin on public.number_sequences for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() = 'admin')
  with check (company_id = public.current_company_id() and public.current_role_name() = 'admin');

-- Invoices: admin, sales, accountant
create policy invoices_rw on public.invoices for all to authenticated
  using (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'sales', 'accountant'))
  with check (company_id = public.current_company_id() and public.current_role_name() in ('admin', 'sales', 'accountant'));

-- Invoice lines follow their invoice
create policy invoice_lines_rw on public.invoice_lines for all to authenticated
  using (exists (
    select 1 from public.invoices i
    where i.id = invoice_lines.invoice_id
      and i.company_id = public.current_company_id()
      and public.current_role_name() in ('admin', 'sales', 'accountant')
  ))
  with check (exists (
    select 1 from public.invoices i
    where i.id = invoice_lines.invoice_id
      and i.company_id = public.current_company_id()
      and public.current_role_name() in ('admin', 'sales', 'accountant')
  ));
