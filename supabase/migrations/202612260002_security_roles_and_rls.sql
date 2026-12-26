alter table public.profiles
  add column if not exists role text not null default 'user',
  add column if not exists status text not null default 'active';

create index if not exists profiles_role_status_idx on public.profiles (role, status);
create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles add constraint profiles_role_check check (role in ('admin', 'user'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_status_check') then
    alter table public.profiles add constraint profiles_status_check check (status in ('active', 'inactive'));
  end if;
end $$;

create schema if not exists private;
revoke all on schema private from public;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if nullif(trim(new.raw_user_meta_data ->> 'full_name'), '') is null then
    raise exception 'full_name is required to create a profile';
  end if;
  insert into public.profiles (id, full_name)
  values (new.id, trim(new.raw_user_meta_data ->> 'full_name'));
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and status = 'active'
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Admins can view all profiles"
  on public.profiles for select to authenticated
  using ((select private.is_admin()));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke insert, delete on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;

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

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
before update on public.profiles
for each row execute function public.protect_profile_fields();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

drop function if exists public.handle_new_user();

comment on column public.profiles.role is 'Authorization role. Never accept this field from a public client.';
comment on column public.profiles.status is 'Account status controlled by server-side administration.';
