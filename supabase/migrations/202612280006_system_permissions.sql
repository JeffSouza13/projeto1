create table if not exists public.system_permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.system_member_permissions (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  permission_id uuid not null references public.system_permissions(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (system_id, user_id, permission_id)
);

create index if not exists system_member_permissions_user_idx
  on public.system_member_permissions (system_id, user_id);
create index if not exists system_member_permissions_permission_idx
  on public.system_member_permissions (permission_id);

insert into public.system_permissions (key, name, description)
values
  ('users.view', 'Consultar usuários', 'Permite consultar usuários do Sistema Filho.'),
  ('users.manage', 'Gerenciar usuários', 'Permite convidar e administrar usuários do Sistema Filho.'),
  ('settings.view', 'Consultar configurações', 'Permite consultar configurações do ambiente.'),
  ('settings.manage', 'Gerenciar configurações', 'Permite alterar configurações do ambiente.')
on conflict (key) do update set name = excluded.name, description = excluded.description;

create or replace function private.has_system_permission(target_system_id uuid, permission_key text)
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.child_system_memberships membership
    join public.profiles profile on profile.id = membership.user_id
    left join public.system_member_permissions assignment
      on assignment.system_id = membership.system_id
      and assignment.user_id = membership.user_id
    left join public.system_permissions permission on permission.id = assignment.permission_id
    where membership.system_id = target_system_id
      and membership.user_id = (select auth.uid())
      and membership.status = 'active'
      and profile.status = 'active'
      and (membership.role = 'admin' or permission.key = permission_key)
  );
$$;

revoke all on function private.has_system_permission(uuid, text) from public, anon;
grant execute on function private.has_system_permission(uuid, text) to authenticated;

alter table public.system_permissions enable row level security;
alter table public.system_member_permissions enable row level security;

create policy "System members can view system permissions"
  on public.system_permissions for select to authenticated
  using (true);

create policy "Users can view their system permissions"
  on public.system_member_permissions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_platform_manager()) or (select private.is_child_system_admin(system_id)));

revoke insert, update, delete on public.system_permissions from anon, authenticated;
revoke insert, update, delete on public.system_member_permissions from anon, authenticated;
grant select on public.system_permissions, public.system_member_permissions to authenticated;
