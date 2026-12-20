-- ===========================================================================
-- Sirati — initial schema
-- Run with `supabase db push`, or paste into the Supabase SQL editor.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 160),
  preferred_locale text not null default 'fr' check (preferred_locale in ('ar', 'fr', 'en')),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, preferred_locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when new.raw_user_meta_data ->> 'locale' in ('ar', 'fr', 'en')
        then new.raw_user_meta_data ->> 'locale'
      else 'fr'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- resumes — one row per CV. `document` is the Zod-validated ResumeDocument.
-- ---------------------------------------------------------------------------

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled' check (char_length(title) between 1 and 160),
  locale text not null default 'fr' check (locale in ('ar', 'fr', 'en')),
  template_id text not null default 'classic' check (template_id in ('classic', 'compact', 'modern')),
  document jsonb not null,
  schema_version integer not null default 1 check (schema_version >= 1),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resumes_document_is_object check (jsonb_typeof(document) = 'object'),
  -- Cheap server-side guard against oversized payloads (the app enforces the
  -- precise shape with Zod; this stops abuse at the database boundary).
  constraint resumes_document_size check (pg_column_size(document) < 262144)
);

create index resumes_user_updated_idx on public.resumes (user_id, updated_at desc);
create index resumes_user_active_idx on public.resumes (user_id) where is_archived = false;

create trigger resumes_set_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- resume_versions — undo history / restore points
-- ---------------------------------------------------------------------------

create table public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content jsonb not null,
  label text not null default '',
  created_at timestamptz not null default now(),
  constraint resume_versions_content_is_object check (jsonb_typeof(content) = 'object')
);

create index resume_versions_resume_idx on public.resume_versions (resume_id, created_at desc);

-- ---------------------------------------------------------------------------
-- exports — cache of generated files (private storage bucket `exports`)
-- ---------------------------------------------------------------------------

create table public.exports (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  format text not null check (format in ('pdf', 'docx', 'txt')),
  storage_path text not null,
  bytes integer not null default 0 check (bytes >= 0),
  created_at timestamptz not null default now()
);

create index exports_resume_idx on public.exports (resume_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security — every table, no exceptions
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_versions enable row level security;
alter table public.exports enable row level security;

-- profiles: a user sees and edits only their own row.
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- resumes: full CRUD on own rows only.
create policy "resumes_select_own" on public.resumes
  for select using (auth.uid() = user_id);
create policy "resumes_insert_own" on public.resumes
  for insert with check (auth.uid() = user_id);
create policy "resumes_update_own" on public.resumes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "resumes_delete_own" on public.resumes
  for delete using (auth.uid() = user_id);

-- resume_versions: own rows only, and the parent resume must be owned too.
create policy "resume_versions_select_own" on public.resume_versions
  for select using (auth.uid() = user_id);
create policy "resume_versions_insert_own" on public.resume_versions
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.resumes r where r.id = resume_id and r.user_id = auth.uid())
  );
create policy "resume_versions_delete_own" on public.resume_versions
  for delete using (auth.uid() = user_id);

-- exports: own rows only.
create policy "exports_select_own" on public.exports
  for select using (auth.uid() = user_id);
create policy "exports_insert_own" on public.exports
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.resumes r where r.id = resume_id and r.user_id = auth.uid())
  );
create policy "exports_delete_own" on public.exports
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Storage: private `exports` bucket, path = {user_id}/{resume_id}/{file}
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('exports', 'exports', false)
on conflict (id) do nothing;

create policy "exports_bucket_select_own" on storage.objects
  for select using (
    bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "exports_bucket_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "exports_bucket_delete_own" on storage.objects
  for delete using (
    bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text
  );
