# Stage 2B Core Identity & Projects — Security Validation

**Validation date:** 2026-12-05  
**Repository:** `A04runSP/ard-aura-engine`  
**Branch:** `stage-2b/core-database-foundation`  
**PR:** #4 (open, unmerged)  
**Target used for validation:** disposable Supabase project `ard-engine-prod` (`zbzngbyuqgderewcearr`)  
**Canonical database:** `ard-workspace-db` (`zalfrtsjpiipijrltpyx`) — not modified.

## Scope and safety boundary

Validation was performed only against the disposable test project. Actor fixtures and project records used for RLS checks were created inside SQL transactions and rolled back. No test identities or project fixtures were retained.

The canonical database, production configuration, PR merge state, and Auth leaked-password setting were not changed.

The test project's `pg_graphql` extension was dropped after inspection of the current application source. The Stage 2B client source uses `@supabase/supabase-js` for Auth and contains no GraphQL client, GraphQL operations, PostgREST `.from()` queries, or Supabase `.rpc()` calls yet. The Project Hub's project list and create flow remain local preview state, so persistent project CRUD is not implemented in this branch. This is evidence about the current branch, not a guarantee about future integrations.

## Test results

### Previously executed Stage 2B checks

The earlier isolated actor-matrix and project-creation tests passed for:

- Owner can read own project; project member can read shared project; unrelated authenticated user cannot.
- Anonymous access is denied.
- Project creation and the default-settings trigger produce exactly one settings row.
- `create_project()` works and creates exactly one settings row.
- Owner ID tampering is blocked.
- Admin cannot promote an editor to admin or invite another admin.
- Admin can update project metadata and downgrade editor to viewer.
- Editor cannot update project metadata.
- Viewer cannot update settings or add members.
- Viewer cannot read another user's profile.
- Outsider cannot archive a project.
- Owner can archive through `archive_project()`.
- Authenticated clients cannot hard-delete projects.
- Authenticated clients cannot supply `archived_at` during direct project insertion.

### Additional checks executed on 2026-12-05

All checks below passed:

| Check | Result |
|---|---|
| Admin cannot read a separate project | PASS |
| Admin can read settings in their project | PASS |
| Editor cannot read another project or its settings | PASS |
| Editor cannot update project metadata | PASS; RLS filters the row |
| Viewer cannot update project settings | PASS; RLS filters the row |
| Viewer cannot promote self to admin | PASS; RLS filters the row |
| Outsider cannot read project or membership rows | PASS |
| User can read and update own profile | PASS |
| User cannot read another user's profile | PASS |
| Profile ID cannot be updated by authenticated clients | PASS; no column UPDATE privilege |
| Membership `project_id`, `user_id`, and `invited_by` cannot be updated by authenticated clients | PASS; no column UPDATE privilege |
| Settings `project_id` cannot be updated by authenticated clients | PASS; no column UPDATE privilege |
| One settings row per project | PASS; `project_settings.project_id` is the primary key |
| Admin cannot archive a project | PASS; permission denied |
| Owner archive sets `archived_at` | PASS |
| Repeated archive attempt is rejected | PASS |

### Privilege and function review

- Anonymous role has no SELECT, INSERT, UPDATE, or DELETE table privileges on `profiles`, `projects`, `project_members`, or `project_settings`.
- Anonymous role cannot execute `archive_project(uuid)` or `create_project(text,text)`.
- Authenticated role can execute both intended RPCs.
- `create_project(text,text)` is SECURITY INVOKER with `search_path = pg_catalog`.
- `archive_project(uuid)` is SECURITY DEFINER, owned by `postgres`, with `search_path = pg_catalog`. It rejects a null `auth.uid()`, updates only the requested project where `owner_id = auth.uid()` and `archived_at IS NULL`, and raises if no row was updated.
- The private schema is not usable by anon; authenticated has schema USAGE for the helper functions used by policies.

## Security advisor findings

The latest Supabase security scan reports two warnings:

1. **Leaked Password Protection Disabled** — Auth configuration warning. Left unchanged; changing Auth configuration was outside this validation authorization.
2. **Authenticated SECURITY DEFINER Function Executable** — `public.archive_project(uuid)`. This is an intentional authenticated RPC in the current design. The implementation was reviewed and owner-only behavior tested, but the advisor warning remains and must be documented as an accepted design risk or addressed in a future architecture change.

The earlier GraphQL exposure warning no longer appears after `pg_graphql` was removed from the isolated test project. This extension change was test-environment-only and is not part of the PR migration.

## Conclusion

The tested Stage 2B RLS, column privileges, project-creation/settings invariant, and owner-only archive behavior passed the checks listed above. This is **not a claim that the entire application or production system is security-certified**.

PR #4 remains open and unmerged. The canonical database remains untouched. Before applying the migration to the canonical project, perform a final migration review and obtain separate explicit approval. Re-run the security advisor after any further schema/function changes.

## Post-correction exact-file revalidation — 2026-12-05

The migration's `private.create_default_project_settings()` trigger function had an invalid single-dollar delimiter. The migration was corrected to use a matching `$$ ... $$` PL/pgSQL body delimiter.

- Corrected migration commit: `35019171c07b6132318d2f771f56b0f81cad7682`
- Corrected migration blob SHA: `7683f238fe1c2721899946284b1dde8b1d8e4343`
- Revalidation target: disposable `ard-engine-prod` only.
- The four Stage 2B tables and their dependent objects were reset and recreated from the exact corrected GitHub migration file. The existing `private` schema, `public.rls_auto_enable()`, and `ensure_rls` event trigger were preserved.
- The exact-file migration applied successfully.
- Post-apply inspection confirmed four Stage 2B public tables with RLS enabled, 13 policies, and the project-default-settings trigger.
- Preservation checks confirmed `ensure_rls` and `public.rls_auto_enable()` remain present.
- Transactional functional smoke tests passed for direct project insertion, `create_project()`, exactly one default settings row for each creation path, and owner-only archive. Test records were rolled back.
- The latest security advisor still reports the same two warnings: leaked-password protection disabled and authenticated execution of the intentional `public.archive_project(uuid)` SECURITY DEFINER RPC.

This exact-file revalidation does not constitute a full application security certification. The actor-matrix results above remain the broader authorization evidence; this revalidation specifically closes the migration syntax/reproducibility gap. The canonical `ard-workspace-db` project was not modified.
