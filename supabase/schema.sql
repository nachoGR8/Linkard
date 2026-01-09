-- Supabase schema for Linkard MVP
-- Run this in Supabase SQL Editor.

-- Extensions
create extension if not exists pgcrypto;
create extension if not exists unaccent;

-- Helper: slugify
create or replace function public.slugify(input text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(lower(unaccent(coalesce(input, ''))), '[^a-z0-9]+', '-', 'g'))
$$;

-- Helper: generate unique slug
create or replace function public.generate_unique_slug(full_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  suffix text;
  tries int := 0;
begin
  base := public.slugify(full_name);
  if base = '' then
    base := 'tarjeta';
  end if;

  candidate := base;
  while exists (select 1 from public.cards c where c.slug = candidate) loop
    tries := tries + 1;
    suffix := substr(encode(gen_random_bytes(4), 'hex'), 1, 6);
    candidate := base || '-' || suffix;
    if tries > 20 then
      raise exception 'Could not generate unique slug';
    end if;
  end loop;

  return candidate;
end;
$$;

-- Timestamp trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

-- Billing / plan (for subscriptions)
alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists subscription_status text;
alter table public.profiles add column if not exists current_period_end timestamptz;
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists stripe_subscription_id text;
alter table public.profiles add column if not exists stripe_price_id text;

create unique index if not exists profiles_stripe_customer_id_ux on public.profiles(stripe_customer_id) where stripe_customer_id is not null;
create unique index if not exists profiles_stripe_subscription_id_ux on public.profiles(stripe_subscription_id) where stripe_subscription_id is not null;

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- cards
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  full_name text not null,
  job_title text,
  company text,
  phone text,
  email text,
  photo_url text,
  linkedin text,
  instagram text,
  website text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cards_user_id_idx on public.cards(user_id);
create index if not exists cards_slug_idx on public.cards(slug);

alter table public.cards enable row level security;

drop policy if exists cards_select_own on public.cards;
create policy "cards_select_own"
on public.cards
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists cards_insert_own on public.cards;
create policy "cards_insert_own"
on public.cards
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists cards_update_own on public.cards;
create policy "cards_update_own"
on public.cards
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists cards_delete_own on public.cards;
create policy "cards_delete_own"
on public.cards
for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.cards_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is null then
    new.user_id := auth.uid();
  end if;

  if new.slug is null or btrim(new.slug) = '' then
    new.slug := public.generate_unique_slug(new.full_name);
  else
    new.slug := public.slugify(new.slug);
  end if;

  return new;
end;
$$;

drop trigger if exists cards_before_insert on public.cards;
create trigger cards_before_insert
before insert on public.cards
for each row execute procedure public.cards_before_insert();

drop trigger if exists cards_set_updated_at on public.cards;
create trigger cards_set_updated_at
before update on public.cards
for each row execute procedure public.set_updated_at();

-- visits
create table if not exists public.visits (
  id bigint generated by default as identity primary key,
  card_id uuid not null references public.cards(id) on delete cascade,
  visited_at timestamptz not null default now(),
  ip_hash text,
  user_agent text
);

create index if not exists visits_card_id_idx on public.visits(card_id);
create index if not exists visits_visited_at_idx on public.visits(visited_at);

alter table public.visits enable row level security;

-- anyone can insert visits (anon or authenticated)
drop policy if exists visits_insert_anyone on public.visits;
create policy "visits_insert_anyone"
on public.visits
for insert
to anon, authenticated
with check (true);

-- owner can read visits for their own cards
drop policy if exists visits_select_owner on public.visits;
create policy "visits_select_owner"
on public.visits
for select
to authenticated
using (
  exists (
    select 1
    from public.cards c
    where c.id = visits.card_id
      and c.user_id = auth.uid()
  )
);

-- no update/delete policies on visits => not allowed under RLS

-- RPC: public read card by slug (no direct table access)
create or replace function public.public_get_card_by_slug(p_slug text)
returns table (
  id uuid,
  slug text,
  full_name text,
  job_title text,
  company text,
  phone text,
  email text,
  photo_url text,
  linkedin text,
  instagram text,
  website text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    c.id,
    c.slug,
    c.full_name,
    c.job_title,
    c.company,
    c.phone,
    c.email,
    c.photo_url,
    c.linkedin,
    c.instagram,
    c.website,
    c.created_at,
    c.updated_at
  from public.cards c
  where c.slug = public.slugify(p_slug)
  limit 1;
$$;

grant execute on function public.public_get_card_by_slug(text) to anon, authenticated;

-- RPC: log visit by slug (captures hashed IP from headers when available)
create or replace function public.log_visit(p_slug text, p_user_agent text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card_id uuid;
  headers json;
  ip text;
  ua text;
begin
  select id into v_card_id
  from public.cards
  where slug = public.slugify(p_slug)
  limit 1;

  if v_card_id is null then
    return;
  end if;

  headers := null;
  begin
    headers := current_setting('request.headers', true)::json;
  exception when others then
    headers := null;
  end;

  ip := coalesce(
    (headers->>'x-forwarded-for'),
    (headers->>'cf-connecting-ip'),
    (headers->>'x-real-ip')
  );

  if ip is not null and position(',' in ip) > 0 then
    ip := split_part(ip, ',', 1);
  end if;

  ua := coalesce(p_user_agent, headers->>'user-agent');

  insert into public.visits(card_id, ip_hash, user_agent)
  values (
    v_card_id,
    case when ip is null then null else encode(digest(ip, 'sha256'), 'hex') end,
    ua
  );
end;
$$;

grant execute on function public.log_visit(text, text) to anon, authenticated;
