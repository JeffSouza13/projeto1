-- Extend client and system lifecycle without removing existing records.
alter table public.clients
  add column if not exists trade_name text,
  add column if not exists person_type text,
  add column if not exists segment text,
  add column if not exists whatsapp text,
  add column if not exists postal_code text,
  add column if not exists street text,
  add column if not exists address_number text,
  add column if not exists complement text,
  add column if not exists district text,
  add column if not exists city text,
  add column if not exists state text;

alter table public.clients drop constraint if exists clients_status_check;
alter table public.clients add constraint clients_status_check check (status in ('active','inactive','archived'));
alter table public.clients add constraint clients_person_type_check check (person_type is null or person_type in ('individual','company'));

alter table public.child_systems
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

create index if not exists clients_status_created_idx on public.clients(status, created_at desc);
create index if not exists clients_name_search_idx on public.clients using gin (to_tsvector('simple', coalesce(company_name,'') || ' ' || coalesce(responsible_name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(document,'')));

drop policy if exists "Platform managers can view clients" on public.clients;
create policy "Authorized platform staff can view clients"
  on public.clients for select to authenticated
  using ((select private.has_platform_permission('clients.view')));

drop policy if exists "Platform managers and members can view child systems" on public.child_systems;
create policy "Authorized platform staff and active members can view child systems"
  on public.child_systems for select to authenticated
  using ((select private.has_platform_permission('systems.view')) or (select private.has_child_system_access(id)));

create or replace function public.provision_child_system(payload jsonb, actor uuid)
returns public.child_systems
language plpgsql
security definer
set search_path = ''
as $$
declare created public.child_systems;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then raise exception 'service role required'; end if;
  insert into public.child_systems(name, client_id, system_type, slug, description, access_domain, created_by)
  values (payload->>'name', (payload->>'client_id')::uuid, payload->>'system_type', payload->>'slug', coalesce(payload->>'description',''), nullif(payload->>'access_domain',''), actor)
  returning * into created;
  insert into public.system_settings(system_id) values (created.id);
  insert into public.audit_logs(actor_user_id, client_id, system_id, action, entity_type, entity_id)
  values (actor, created.client_id, created.id, 'system.created', 'child_system', created.id);
  return created;
end;
$$;
revoke all on function public.provision_child_system(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.provision_child_system(jsonb, uuid) to service_role;
