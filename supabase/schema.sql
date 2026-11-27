-- =====================================================================
-- Abroadly · Supabase-Schema
-- Im Supabase-Dashboard unter "SQL Editor" komplett ausführen.
-- Legt Tabellen, Row Level Security, Trigger und den privaten
-- Storage-Bucket "documents" an. Mehrfaches Ausführen ist unkritisch.
-- =====================================================================

-- ---------- Profile (1:1 zu auth.users) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  first_name text not null default '',
  last_name text not null default '',
  matrikel text not null default '',
  semester text not null default 'Wintersemester 2027/28',
  stay_start text not null default '2027-09',
  stay_end text not null default '2028-02',
  selection_confirmed boolean not null default false,
  confirmed_university text,
  confirmed_at timestamptz,
  notif_deadlines boolean not null default true,
  notif_events boolean not null default true,
  notif_status boolean not null default false,
  housing_checklist text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Favoriten (max. 5, sortiert) ----------
create table if not exists public.favorites (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  location text not null default '',
  position smallint not null default 0 check (position between 0 and 4),
  created_at timestamptz not null default now()
);
create index if not exists favorites_user_idx on public.favorites (user_id, position);

-- ---------- Dokumente (Metadaten; Dateien im Storage) ----------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  doc_type text not null check (doc_type in ('cv', 'grades', 'la', 'lang')),
  file_name text not null,
  file_size integer not null check (file_size > 0 and file_size <= 5242880),
  storage_path text not null,
  uploaded_at timestamptz not null default now(),
  unique (user_id, doc_type)
);

-- ---------- Termine / To-dos ----------
create table if not exists public.events (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('meeting', 'todo', 'event')),
  title text not null check (char_length(title) between 1 and 80),
  step smallint not null default 3,
  date date not null,
  start_time time not null default '09:00',
  end_time time not null default '09:30',
  timezone text not null default 'Europe/Berlin',
  location_type text not null default 'online' check (location_type in ('vor-ort', 'online')),
  location text not null default '',
  note text not null default '' check (char_length(note) <= 500),
  reminder text not null default '1d' check (reminder in ('none', '15m', '1h', '1d')),
  email_reminder boolean not null default false,
  organizer text not null default '',
  status text not null default 'open' check (status in ('open', 'confirmed', 'done')),
  created_by text not null default 'user' check (created_by in ('user', 'office')),
  created_at timestamptz not null default now()
);
create index if not exists events_user_idx on public.events (user_id, date);

-- ---------- Row Level Security: jede Person sieht nur ihre eigenen Daten ----------
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.documents enable row level security;
alter table public.events enable row level security;

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "favorites_own" on public.favorites;
create policy "favorites_own" on public.favorites for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "documents_own" on public.documents;
create policy "documents_own" on public.documents for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "events_own" on public.events;
create policy "events_own" on public.events for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Maximal 5 Favoriten pro Person
create or replace function public.enforce_favorite_limit() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.favorites where user_id = new.user_id and id <> new.id) >= 5 then
    raise exception 'Maximal 5 Favoriten erlaubt';
  end if;
  return new;
end $$;
drop trigger if exists favorites_limit on public.favorites;
create trigger favorites_limit before insert on public.favorites
  for each row execute function public.enforce_favorite_limit();

-- ---------- Neues Konto: Profil + Standardtermine des International Office ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, first_name, last_name, matrikel)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce(new.raw_user_meta_data ->> 'matrikel', '')
  )
  on conflict (id) do nothing;

  insert into public.events (id, user_id, kind, title, step, date, start_time, end_time, location_type, location, reminder, organizer, status, created_by)
  values
    (gen_random_uuid(), new.id, 'meeting', 'Beratungsgespräch', 2, '2026-12-05', '14:30', '15:00', 'online', 'Online', '1d', 'International Office', 'confirmed', 'office'),
    (gen_random_uuid(), new.id, 'event', 'Infoabend Auslandssemester', 3, '2026-12-20', '18:00', '19:30', 'vor-ort', 'Wird noch bekannt gegeben', '1d', 'International Office', 'open', 'office');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- E-Mail im Profil aktuell halten, wenn sie in Auth geändert wird
create or replace function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_email on auth.users;
create trigger on_auth_user_email after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- ---------- Storage: privater Bucket für PDFs (max. 5 MB) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['application/pdf'];

-- Dateien liegen unter <user-id>/<dokumenttyp>/<datei>; Zugriff nur auf den eigenen Ordner
drop policy if exists "documents_read_own" on storage.objects;
create policy "documents_read_own" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "documents_insert_own" on storage.objects;
create policy "documents_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "documents_update_own" on storage.objects;
create policy "documents_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "documents_delete_own" on storage.objects;
create policy "documents_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Konto löschen (Profil → „Konto löschen“) ----------
-- Löscht das eigene Konto in auth.users. Profil, Favoriten, Dokument-Einträge und
-- Termine werden per ON DELETE CASCADE mitgelöscht. Die PDF-Dateien entfernt die App
-- vorher über die Storage-API (direktes Löschen in storage.objects ist gesperrt).
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Nicht angemeldet';
  end if;
  delete from auth.users where id = uid;
end $$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
