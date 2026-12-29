-- Dashboard branding has its own projection so contact details stay private.
create table public.system_branding (
  system_id uuid primary key references public.child_systems(id) on delete cascade,
  company_name text, primary_color text, secondary_color text, logo_url text
);
alter table public.system_branding enable row level security;
revoke all on public.system_branding from public, anon, authenticated;
grant select on public.system_branding to authenticated;
create policy branding_read on public.system_branding for select to authenticated
using ((select private.has_platform_permission('systems.view')) or private.has_child_system_access(system_id));

create function private.sync_system_branding() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.system_branding where system_id = old.system_id;
    return old;
  end if;
  if tg_op = 'UPDATE' and new.system_id <> old.system_id then
    delete from public.system_branding where system_id = old.system_id;
  end if;
  insert into public.system_branding(system_id, company_name, primary_color, secondary_color, logo_url)
  values(new.system_id,new.company_name,new.primary_color,new.secondary_color,new.logo_url)
  on conflict(system_id) do update set company_name=excluded.company_name,
    primary_color=excluded.primary_color, secondary_color=excluded.secondary_color, logo_url=excluded.logo_url;
  return new;
end $$;
revoke all on function private.sync_system_branding() from public, anon, authenticated;
create trigger sync_branding after insert or update or delete on public.system_settings
for each row execute function private.sync_system_branding();
insert into public.system_branding select system_id,company_name,primary_color,secondary_color,logo_url from public.system_settings;

alter policy "Authorized users can view system settings" on public.system_settings
using ((select private.has_platform_permission('systems.view')) or
  (private.has_child_system_access(system_id) and private.has_system_permission(system_id,'settings.view')));
alter policy "Authorized users can view audit logs" on public.audit_logs
using ((select private.has_platform_permission('systems.view')));
