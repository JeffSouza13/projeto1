drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Users and admins can view profiles"
  on public.profiles for select to authenticated
  using (
    (select auth.uid()) = id
    or (select private.is_admin())
  );
