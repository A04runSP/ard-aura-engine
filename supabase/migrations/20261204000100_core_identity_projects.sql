-- ARD Aura Engine — Stage 2B core database foundation
-- REVIEW DRAFT: do not apply to ard-workspace-db until isolated validation passes
-- Target: zalfrtsjpiipijrltpyx
-- Scope: profiles, projects, project_members, project_settings only.
-- Storage, notes, tasks, stories and files are intentionally out of scope.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Application profile: identity remains owned by Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint profiles_display_name_length
    check (display_name is null or char_length(btrim(display_name)) between 1 and 80)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  description text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  archived_at timestamptz,
  constraint projects_name_length
    check (char_length(btrim(name)) between 1 and 120),
  constraint projects_description_length
    check (description is null or char_length(description) <= 2000)
);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor', 'viewer')),
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz not null default pg_catalog.now(),
  constraint project_members_unique_user unique (project_id, user_id)
);

create table public.project_settings (
  project_id uuid primary key references public.projects(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index projects_owner_updated_idx
  on public.projects (owner_id, updated_at desc);
create index project_members_user_project_idx
  on public.project_members (user_id, project_id);
create index project_members_project_role_idx
  on public.project_members (project_id, role);

-- Shared timestamp maintenance. Trigger invocation does not grant client EXECUTE.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();
create trigger projects_set_updated_at
before update on public.projects
for each row execute function private.set_updated_at();
create trigger project_settings_set_updated_at
before update on public.project_settings
for each row execute function private.set_updated_at();

-- Every project insert receives default settings in the same transaction.
-- This prevents direct table inserts from bypassing the project+settings invariant.
create or replace function private.create_default_project_settings()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  insert into public.project_settings (project_id, preferences)
  values (new.id, '{}'::jsonb);
  return new;
end;
$$;
revoke all on function private.create_default_project_settings() from public, anon, authenticated;

create trigger projects_create_default_settings
after insert on public.projects
for each row execute function private.create_default_project_settings();

-- Boolean-only SECURITY DEFINER helpers avoid recursive project_members RLS.
create or replace function private.is_project_member(p_project_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.project_members pm
       where pm.project_id = p_project_id
         and pm.user_id = (select auth.uid())
     );
$$;

create or replace function private.has_project_role(p_project_id uuid, p_roles text[])
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.project_members pm
       where pm.project_id = p_project_id
         and pm.user_id = (select auth.uid())
         and pm.role = any (p_roles)
     );
$$;

create or replace function private.is_project_owner(p_project_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.projects p
       where p.id = p_project_id
         and p.owner_id = (select auth.uid())
     );
$$;

revoke all on function private.is_project_member(uuid) from public, anon, authenticated;
revoke all on function private.has_project_role(uuid, text[]) from public, anon, authenticated;
revoke all on function private.is_project_owner(uuid) from public, anon, authenticated;
grant execute on function private.is_project_member(uuid) to authenticated;
grant execute on function private.has_project_role(uuid, text[]) to authenticated;
grant execute on function private.is_project_owner(uuid) to authenticated;

-- All exposed application tables require explicit grants and RLS.
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_settings enable row level security;

revoke all on table public.profiles, public.projects, public.project_members, public.project_settings
  from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant insert (id, display_name, avatar_path) on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;

grant select on public.projects to authenticated;
-- Do not allow clients to set archived_at during project creation.
-- Archival must go through the owner-checked archive_project() RPC.
revoke insert on public.projects from authenticated;
grant insert (owner_id, name, description) on public.projects to authenticated;
grant update (name, description) on public.projects to authenticated;

grant select on public.project_members to authenticated;
grant insert (project_id, user_id, role, invited_by) on public.project_members to authenticated;
grant update (role) on public.project_members to authenticated;
grant delete on public.project_members to authenticated;

grant select on public.project_settings to authenticated;
grant insert (project_id, preferences) on public.project_settings to authenticated;
grant update (preferences) on public.project_settings to authenticated;

-- Profiles: lazily created and maintained by the authenticated identity itself.
create policy profiles_select_own on public.profiles
for select to authenticated
using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
for insert to authenticated
with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Projects: owner and members can read; only owner/admin can edit ordinary fields.
create policy projects_select_authorized on public.projects
for select to authenticated
using (
  owner_id = (select auth.uid())
  or (select private.is_project_member(id))
);
create policy projects_insert_as_owner on public.projects
for insert to authenticated
with check (owner_id = (select auth.uid()));
create policy projects_update_owner_or_admin on public.projects
for update to authenticated
using (
  owner_id = (select auth.uid())
  or (select private.has_project_role(id, array['admin']::text[]))
)
with check (
  owner_id = (select auth.uid())
  or (select private.has_project_role(id, array['admin']::text[]))
);

-- Membership: owners manage all roles; admins only editor/viewer rows.
create policy project_members_select_project on public.project_members
for select to authenticated
using (
  (select private.is_project_owner(project_id))
  or (select private.is_project_member(project_id))
);
create policy project_members_insert_authorized on public.project_members
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and user_id <> (
    select p.owner_id from public.projects p where p.id = project_id
  )
  and (
    (select private.is_project_owner(project_id))
    or (
      (select private.has_project_role(project_id, array['admin']::text[]))
      and role in ('editor', 'viewer')
    )
  )
);
create policy project_members_update_authorized on public.project_members
for update to authenticated
using (
  (select private.is_project_owner(project_id))
  or (
    role in ('editor', 'viewer')
    and (select private.has_project_role(project_id, array['admin']::text[]))
  )
)
with check (
  (select private.is_project_owner(project_id))
  or (
    role in ('editor', 'viewer')
    and (select private.has_project_role(project_id, array['admin']::text[]))
  )
);
create policy project_members_delete_authorized on public.project_members
for delete to authenticated
using (
  (select private.is_project_owner(project_id))
  or (
    role in ('editor', 'viewer')
    and (select private.has_project_role(project_id, array['admin']::text[]))
  )
);

-- Settings: readable by all project members; writable only by owner/admin.
create policy project_settings_select_authorized on public.project_settings
for select to authenticated
using (
  (select private.is_project_owner(project_id))
  or (select private.is_project_member(project_id))
);
create policy project_settings_insert_owner_or_admin on public.project_settings
for insert to authenticated
with check (
  (select private.is_project_owner(project_id))
  or (select private.has_project_role(project_id, array['admin']::text[]))
);
create policy project_settings_update_owner_or_admin on public.project_settings
for update to authenticated
using (
  (select private.is_project_owner(project_id))
  or (select private.has_project_role(project_id, array['admin']::text[]))
)
with check (
  (select private.is_project_owner(project_id))
  or (select private.has_project_role(project_id, array['admin']::text[]))
);

-- Atomic SECURITY INVOKER project + default settings creation.
create or replace function public.create_project(p_name text, p_description text default null)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_project_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Project name must be between 1 and 120 characters' using errcode = '22023';
  end if;
  if p_description is not null and char_length(p_description) > 2000 then
    raise exception 'Project description is too long' using errcode = '22023';
  end if;

  insert into public.projects (owner_id, name, description)
  values ((select auth.uid()), btrim(p_name), p_description)
  returning id into v_project_id;


  return v_project_id;
end;
$$;
revoke all on function public.create_project(text, text) from public, anon;
grant execute on function public.create_project(text, text) to authenticated;

-- The only intentional public SECURITY DEFINER RPC: owner-checked soft archive.
create or replace function public.archive_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  update public.projects
     set archived_at = pg_catalog.now(),
         updated_at = pg_catalog.now()
   where id = p_project_id
     and owner_id = (select auth.uid())
     and archived_at is null;

  if not found then
    raise exception 'Project not found or archive not permitted' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.archive_project(uuid) from public, anon, authenticated;
grant execute on function public.archive_project(uuid) to authenticated;

commit;

-- Mandatory post-migration review (not performed by this file):
-- verify function owners/ACLs, private schema exposure/CREATE privileges,
-- Data API exposure, RLS behavior for cross-table INSERT policies, SQL advisors,
-- and owner/admin/editor/viewer/unrelated/anon actor matrix in an isolated project.
