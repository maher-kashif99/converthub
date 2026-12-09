-- ConvertHub database schema (Supabase / PostgreSQL)
-- Run this once in the Supabase SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_tools (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, tool_id)
);

create table if not exists public.conversion_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  file_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.saved_tools enable row level security;
alter table public.conversion_history enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles: each user manages only their own profile
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Saved tools: each user manages only their own rows
drop policy if exists "own saved tools" on public.saved_tools;
create policy "own saved tools" on public.saved_tools
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Conversion history: each user manages only their own rows
drop policy if exists "own history" on public.conversion_history;
create policy "own history" on public.conversion_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Contact messages: anyone can send, nobody can read through the public API
drop policy if exists "anyone can send" on public.contact_messages;
create policy "anyone can send" on public.contact_messages
  for insert with check (true);
