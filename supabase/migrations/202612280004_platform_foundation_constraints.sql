alter table public.child_systems
  alter column client_id set not null;

create index if not exists platform_member_permissions_permission_idx
  on public.platform_member_permissions (permission_id);
