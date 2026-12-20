-- ===========================================================================
-- Sirati — 0002: Google profile fields + privilege hardening
--
-- 1. Stores the avatar URL Google returns in `user_metadata.picture`.
-- 2. `handle_new_user` now accepts both `full_name` (email sign-up) and
--    `name` / `picture` (Google OAuth) metadata keys.
-- 3. Narrows grants so RLS is not the only line of defence:
--      - `anon` gets nothing on app tables.
--      - users can update only their editable profile columns; `plan` can
--        never be changed by a client (no self-upgrade to 'pro').
-- ===========================================================================

alter table public.profiles
  add column if not exists avatar_url text not null default ''
  check (char_length(avatar_url) <= 2048);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  display_name text;
  avatar text;
begin
  display_name := coalesce(
    nullif(meta ->> 'full_name', ''),
    nullif(meta ->> 'name', ''),
    ''
  );
  avatar := coalesce(
    nullif(meta ->> 'avatar_url', ''),
    nullif(meta ->> 'picture', ''),
    ''
  );

  insert into public.profiles (id, full_name, preferred_locale, avatar_url)
  values (
    new.id,
    left(display_name, 160),
    case
      when meta ->> 'locale' in ('ar', 'fr', 'en') then meta ->> 'locale'
      else 'fr'
    end,
    left(avatar, 2048)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants. RLS decides WHICH rows; grants decide WHICH operations/columns.
-- Supabase's default privileges give anon + authenticated full access to the
-- public schema, so tighten them explicitly.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.resumes, public.resume_versions, public.exports
  from anon;

-- Signed-in users: full DML on their CVs (RLS still limits rows to
-- auth.uid() = user_id).
grant select, insert, update, delete on public.resumes to authenticated;
grant select, insert, delete on public.resume_versions to authenticated;
grant select, insert, delete on public.exports to authenticated;

-- profiles: read your own row; edit only user-editable columns.
-- `plan` is deliberately excluded, so a client cannot set plan = 'pro'.
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, preferred_locale, avatar_url) on public.profiles to authenticated;

-- Profile rows are created by the `on_auth_user_created` trigger only.
drop policy if exists "profiles_insert_own" on public.profiles;
