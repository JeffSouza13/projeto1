-- Access model for one login shared by the platform and child systems.

alter table public.profiles
  drop constraint if exists profiles_role_check;

-- The existing admin becomes the platform owner. Keep the profile id stable.
select set_config('request.jwt.claim.role', 'service_role', true);
update public.profiles
set role = 'owner', updated_at = timezone('utc', now())
where role = 'admin';

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('owner', 'platform_staff', 'user'));

create table if not exists public.child_systems (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.child_system_memberships (
  id uuid primary key default gen_random_uuid(),
  system_id uuid not null references public.child_systems(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (system_id, user_id)
);

create index if not exists child_systems_status_idx
  on public.child_systems (status);
create index if not exists child_system_memberships_user_idx
  on public.child_system_memberships (user_id, status);
create index if not exists child_system_memberships_system_idx
  on public.child_system_memberships (system_id, status);

create or replace function private.is_platform_manager()
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role in ('owner', 'platform_staff')
      and status = 'active'
  );
$$;

create or replace function private.has_child_system_access(target_system_id uuid)
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.child_system_memberships membership
    join public.profiles profile on profile.id = membership.user_id
    join public.child_systems system on system.id = membership.system_id
    where membership.system_id = target_system_id
      and membership.user_id = (select auth.uid())
      and membership.status = 'active'
      and profile.status = 'active'
      and system.status = 'active'
  );
$$;

create or replace function private.is_child_system_admin(target_system_id uuid)
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.child_system_memberships membership
    join public.profiles profile on profile.id = membership.user_id
    where membership.system_id = target_system_id
      and membership.user_id = (select auth.uid())
      and membership.role = 'admin'
      and membership.status = 'active'
      and profile.status = 'active'
  );
$$;

revoke all on function private.is_platform_manager() from public, anon;
revoke all on function private.has_child_system_access(uuid) from public, anon;
revoke all on function private.is_child_system_admin(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_platform_manager() to authenticated;
grant execute on function private.has_child_system_access(uuid) to authenticated;
grant execute on function private.is_child_system_admin(uuid) to authenticated;

alter table public.child_systems enable row level security;
alter table public.child_system_memberships enable row level security;

drop policy if exists "Users and admins can view profiles" on public.profiles;
create policy "Users and platform managers can view profiles"
  on public.profiles for select to authenticated
  using (
    (select auth.uid()) = id
    or (select private.is_platform_manager())
  );

drop policy if exists "Platform managers and members can view child systems" on public.child_systems;
create policy "Platform managers and members can view child systems"
  on public.child_systems for select to authenticated
  using (
    (select private.is_platform_manager())
    or (select private.has_child_system_access(id))
  );

drop policy if exists "Users can view their own child memberships" on public.child_system_memberships;
create policy "Users can view their own child memberships"
  on public.child_system_memberships for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_platform_manager())
    or (select private.is_child_system_admin(system_id))
  );

revoke insert, update, delete on public.child_systems from anon, authenticated;
revoke insert, update, delete on public.child_system_memberships from anon, authenticated;
grant select on public.child_systems, public.child_system_memberships to authenticated;

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    if new.id is distinct from old.id
      or new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.created_at is distinct from old.created_at then
      raise exception 'Protected profile fields can only be changed by a server operation';
    end if;
  end if;
  return new;
end;
$$;

comment on column public.profiles.role is 'Platform role: owner, platform_staff, or user. Never accept from a public client.';
comment on table public.child_systems is 'Child systems available through the shared platform login.';
comment on table public.child_system_memberships is 'Server-managed authorization links between users and child systems.';
