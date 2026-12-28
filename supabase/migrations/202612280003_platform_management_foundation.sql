-- Foundation for the private parent platform and tenant-aware child systems.

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(trim(company_name)) >= 2),
  responsible_name text not null check (char_length(trim(responsible_name)) >= 2),
  email text not null check (position('@' in email) > 1),
  phone text,
  document text,
  address text,
  notes text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.child_systems
  add column if not exists client_id uuid references public.clients(id) on delete restrict,
  add column if not exists system_type text not null default 'custom',
  add column if not exists description text not null default '',
  add column if not exists access_domain text;

alter table public.child_systems
  drop constraint if exists child_systems_status_check;

alter table public.child_systems
  add constraint child_systems_status_check
  check (status in ('active', 'suspended', 'implementing', 'archived'));

alter table public.child_systems
  add constraint child_systems_type_check
  check (system_type in ('physiotherapy', 'aesthetics', 'beauty_salon', 'commercial', 'custom'));

create index if not exists clients_status_idx on public.clients (status);
create index if not exists clients_created_at_idx on public.clients (created_at desc);
create index if not exists child_systems_client_idx on public.child_systems (client_id, status);

create table if not exists public.platform_permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9]+(?:\.[a-z0-9_]+)+$'),
  name text not null,
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.platform_member_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  permission_id uuid not null references public.platform_permissions(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, permission_id)
);

create index if not exists platform_member_permissions_user_idx
  on public.platform_member_permissions (user_id);

create table if not exists public.system_settings (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null unique references public.child_systems(id) on delete cascade,
  company_name text,
  logo_url text,
  primary_color text,
  secondary_color text,
  contact_email text,
  contact_phone text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.system_modules (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z0-9_]+(?:\.[a-z0-9_]+)*$'),
  enabled boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (system_id, module_key)
);

create index if not exists system_modules_system_idx on public.system_modules (system_id, enabled);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  system_id uuid references public.child_systems(id) on delete set null,
  action text not null check (char_length(trim(action)) >= 2),
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_user_id, created_at desc);
create index if not exists audit_logs_client_idx on public.audit_logs (client_id, created_at desc);
create index if not exists audit_logs_system_idx on public.audit_logs (system_id, created_at desc);

create or replace function private.has_platform_permission(permission_key text)
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.profiles profile
    where profile.id = (select auth.uid())
      and profile.status = 'active'
      and (
        profile.role = 'owner'
        or (
          profile.role = 'platform_staff'
          and exists (
            select 1
            from public.platform_member_permissions assignment
            join public.platform_permissions permission on permission.id = assignment.permission_id
            where assignment.user_id = profile.id
              and permission.key = permission_key
          )
        )
      )
  );
$$;

revoke all on function private.has_platform_permission(text) from public, anon;
grant execute on function private.has_platform_permission(text) to authenticated;

alter table public.clients enable row level security;
alter table public.platform_permissions enable row level security;
alter table public.platform_member_permissions enable row level security;
alter table public.system_settings enable row level security;
alter table public.system_modules enable row level security;
alter table public.audit_logs enable row level security;

create policy "Platform managers can view clients"
  on public.clients for select to authenticated
  using ((select private.is_platform_manager()));

create policy "Platform managers can view platform permissions"
  on public.platform_permissions for select to authenticated
  using ((select private.is_platform_manager()));

create policy "Users can view their platform permissions"
  on public.platform_member_permissions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_platform_manager()));

create policy "Authorized users can view system settings"
  on public.system_settings for select to authenticated
  using (
    (select private.is_platform_manager())
    or (select private.has_child_system_access(system_id))
  );

create policy "Authorized users can view system modules"
  on public.system_modules for select to authenticated
  using (
    (select private.is_platform_manager())
    or (select private.has_child_system_access(system_id))
  );

create policy "Authorized users can view audit logs"
  on public.audit_logs for select to authenticated
  using (
    (select private.is_platform_manager())
    or (
      system_id is not null
      and (select private.has_child_system_access(system_id))
    )
  );

revoke insert, update, delete on public.clients from anon, authenticated;
revoke insert, update, delete on public.platform_permissions from anon, authenticated;
revoke insert, update, delete on public.platform_member_permissions from anon, authenticated;
revoke insert, update, delete on public.system_settings from anon, authenticated;
revoke insert, update, delete on public.system_modules from anon, authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;

grant select on public.clients, public.platform_permissions, public.platform_member_permissions,
  public.system_settings, public.system_modules, public.audit_logs to authenticated;

comment on table public.clients is 'Commercial clients managed by the private parent platform.';
comment on table public.platform_permissions is 'Permission catalog for platform staff.';
comment on table public.platform_member_permissions is 'Server-managed platform staff permission assignments.';
comment on table public.system_settings is 'Per-child-system branding and configuration.';
comment on table public.system_modules is 'Per-child-system module flags.';
comment on table public.audit_logs is 'Immutable administrative activity history.';
