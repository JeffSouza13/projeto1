-- Aplicada ao projeto Supabase de produção projeto1 como versão 20261230171816.
-- Mantém as políticas existentes, reforçando o predicado que elas utilizam.
create or replace function private.has_enabled_system_module(target_system_id uuid, target_module_key text)
returns boolean language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from public.child_system_memberships m
    join public.profiles p on p.id=m.user_id
    join public.child_systems s on s.id=m.system_id
    join public.clients c on c.id=s.client_id
    join public.system_modules sm on sm.system_id=s.id
    where m.user_id=(select auth.uid()) and m.system_id=target_system_id
      and m.status='active' and p.status='active'
      and s.status='active' and c.status='active'
      and sm.module_key=target_module_key and sm.enabled
      and target_module_key in ('agenda','clients','finance','reports','users')
  );
$$;
revoke all on function private.has_enabled_system_module(uuid,text) from public,anon;
grant execute on function private.has_enabled_system_module(uuid,text) to authenticated;
-- As RLS de tenant_customers, tenant_appointments e tenant_finance_entries
-- já chamam este predicado em SELECT/INSERT/UPDATE/DELETE.
-- Nenhuma tabela, registro de negócio ou seleção de módulo é removida.
