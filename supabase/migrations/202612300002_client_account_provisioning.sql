-- Client accounts are linked to exactly one client record.
alter table public.clients
  add column if not exists account_user_id uuid unique references auth.users(id) on delete set null;

create or replace function public.provision_client_account(payload jsonb, account_id uuid, actor uuid)
returns public.clients
language plpgsql security definer set search_path = '' as $$
declare created public.clients;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then raise exception 'service role required'; end if;
  insert into public.profiles(id, full_name, role, status)
  values(account_id, payload->>'responsible_name', 'user', 'active')
  on conflict(id) do update set full_name = excluded.full_name, updated_at = timezone('utc', now())
  where public.profiles.role = 'user';
  if not exists(select 1 from public.profiles where id=account_id and role='user' and status='active') then
    raise exception 'account is not eligible for client access';
  end if;
  insert into public.clients(company_name,responsible_name,email,phone,document,notes,account_user_id)
  values(payload->>'company_name',payload->>'responsible_name',lower(payload->>'email'),nullif(payload->>'phone',''),nullif(payload->>'document',''),nullif(payload->>'notes',''),account_id)
  returning * into created;
  insert into public.audit_logs(actor_user_id,client_id,action,entity_type,entity_id,metadata)
  values(actor,created.id,'client.account_created','client',created.id,jsonb_build_object('account_user_id',account_id));
  return created;
end; $$;
revoke all on function public.provision_client_account(jsonb,uuid,uuid) from public,anon,authenticated;
grant execute on function public.provision_client_account(jsonb,uuid,uuid) to service_role;

create or replace function public.provision_child_system(payload jsonb, actor uuid)
returns public.child_systems
language plpgsql security definer set search_path = '' as $$
declare created public.child_systems; account_id uuid;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then raise exception 'service role required'; end if;
  select account_user_id into account_id from public.clients where id=(payload->>'client_id')::uuid and status='active';
  if account_id is null then raise exception 'client account is not provisioned'; end if;
  insert into public.child_systems(name,client_id,system_type,slug,description,created_by,status)
  values(payload->>'name',(payload->>'client_id')::uuid,payload->>'system_type',payload->>'slug',coalesce(payload->>'description',''),actor,'active') returning * into created;
  insert into public.system_settings(system_id) values(created.id);
  insert into public.child_system_memberships(system_id,user_id,role,status) values(created.id,account_id,'admin','active');
  insert into public.audit_logs(actor_user_id,client_id,system_id,action,entity_type,entity_id,metadata)
  values(actor,created.client_id,created.id,'system.provisioned','child_system',created.id,jsonb_build_object('account_user_id',account_id));
  return created;
end; $$;
revoke all on function public.provision_child_system(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.provision_child_system(jsonb,uuid) to service_role;
