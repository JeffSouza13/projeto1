-- Tenant modules and data. All records are scoped to one active child system.
insert into public.system_permissions (key, name, description) values
  ('clients.view','Consultar clientes do estabelecimento','Permite consultar clientes do Sistema Filho.'),
  ('clients.manage','Gerenciar clientes do estabelecimento','Permite criar e alterar clientes do Sistema Filho.'),
  ('agenda.view','Consultar agendamentos','Permite consultar agendamentos do Sistema Filho.'),
  ('agenda.manage','Gerenciar agendamentos','Permite criar e alterar agendamentos do Sistema Filho.'),
  ('finance.view','Consultar financeiro','Permite consultar lançamentos financeiros do Sistema Filho.'),
  ('finance.manage','Gerenciar financeiro','Permite criar e alterar lançamentos financeiros do Sistema Filho.'),
  ('reports.view','Consultar relatórios','Permite consultar indicadores reais do Sistema Filho.')
on conflict (key) do update set name=excluded.name, description=excluded.description;

create table if not exists public.tenant_customers (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 160),
  email text,
  phone text,
  notes text not null default '',
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default timezone('utc',now()),
  updated_at timestamptz not null default timezone('utc',now()),
  unique(system_id,id)
);
create index if not exists tenant_customers_system_created_idx on public.tenant_customers(system_id,created_at desc);

create table if not exists public.tenant_appointments (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 160),
  customer_name text not null default '',
  starts_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','completed','canceled')),
  notes text not null default '',
  created_at timestamptz not null default timezone('utc',now()),
  updated_at timestamptz not null default timezone('utc',now())
);
create index if not exists tenant_appointments_system_starts_idx on public.tenant_appointments(system_id,starts_at desc);

create table if not exists public.tenant_finance_entries (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  description text not null check (char_length(trim(description)) between 2 and 180),
  direction text not null check (direction in ('income','expense')),
  amount numeric(12,2) not null check (amount > 0),
  due_on date not null,
  status text not null default 'pending' check (status in ('pending','paid','canceled')),
  notes text not null default '',
  created_at timestamptz not null default timezone('utc',now()),
  updated_at timestamptz not null default timezone('utc',now())
);
create index if not exists tenant_finance_system_due_idx on public.tenant_finance_entries(system_id,due_on desc);

create or replace function private.has_enabled_system_module(target_system_id uuid, target_module_key text)
returns boolean language sql stable security definer set search_path=''
as $$
  select private.has_child_system_access(target_system_id) and exists (
    select 1 from public.system_modules module
    where module.system_id=target_system_id and module.module_key=target_module_key and module.enabled
  );
$$;
revoke all on function private.has_enabled_system_module(uuid,text) from public,anon;
grant execute on function private.has_enabled_system_module(uuid,text) to authenticated;

alter table public.tenant_customers enable row level security;
alter table public.tenant_appointments enable row level security;
alter table public.tenant_finance_entries enable row level security;

create policy tenant_customers_select on public.tenant_customers for select to authenticated
  using ((select private.has_enabled_system_module(system_id,'clients')) and (select private.has_system_permission(system_id,'clients.view')));
create policy tenant_customers_insert on public.tenant_customers for insert to authenticated
  with check ((select private.has_enabled_system_module(system_id,'clients')) and (select private.has_system_permission(system_id,'clients.manage')));
create policy tenant_customers_update on public.tenant_customers for update to authenticated
  using ((select private.has_enabled_system_module(system_id,'clients')) and (select private.has_system_permission(system_id,'clients.manage')))
  with check ((select private.has_enabled_system_module(system_id,'clients')) and (select private.has_system_permission(system_id,'clients.manage')));
create policy tenant_customers_delete on public.tenant_customers for delete to authenticated
  using ((select private.has_enabled_system_module(system_id,'clients')) and (select private.has_system_permission(system_id,'clients.manage')));

create policy tenant_appointments_select on public.tenant_appointments for select to authenticated
  using ((select private.has_enabled_system_module(system_id,'agenda')) and (select private.has_system_permission(system_id,'agenda.view')));
create policy tenant_appointments_insert on public.tenant_appointments for insert to authenticated
  with check ((select private.has_enabled_system_module(system_id,'agenda')) and (select private.has_system_permission(system_id,'agenda.manage')));
create policy tenant_appointments_update on public.tenant_appointments for update to authenticated
  using ((select private.has_enabled_system_module(system_id,'agenda')) and (select private.has_system_permission(system_id,'agenda.manage')))
  with check ((select private.has_enabled_system_module(system_id,'agenda')) and (select private.has_system_permission(system_id,'agenda.manage')));
create policy tenant_appointments_delete on public.tenant_appointments for delete to authenticated
  using ((select private.has_enabled_system_module(system_id,'agenda')) and (select private.has_system_permission(system_id,'agenda.manage')));

create policy tenant_finance_select on public.tenant_finance_entries for select to authenticated
  using ((select private.has_enabled_system_module(system_id,'finance')) and (select private.has_system_permission(system_id,'finance.view')));
create policy tenant_finance_insert on public.tenant_finance_entries for insert to authenticated
  with check ((select private.has_enabled_system_module(system_id,'finance')) and (select private.has_system_permission(system_id,'finance.manage')));
create policy tenant_finance_update on public.tenant_finance_entries for update to authenticated
  using ((select private.has_enabled_system_module(system_id,'finance')) and (select private.has_system_permission(system_id,'finance.manage')))
  with check ((select private.has_enabled_system_module(system_id,'finance')) and (select private.has_system_permission(system_id,'finance.manage')));
create policy tenant_finance_delete on public.tenant_finance_entries for delete to authenticated
  using ((select private.has_enabled_system_module(system_id,'finance')) and (select private.has_system_permission(system_id,'finance.manage')));

grant select,insert,update,delete on public.tenant_customers,public.tenant_appointments,public.tenant_finance_entries to authenticated;
