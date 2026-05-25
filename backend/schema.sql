-- Schema necessario para o backend JWT do AcessibilidadeUrbana.
-- Rode no SQL Editor do Supabase antes de usar as rotas protegidas.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  role text not null default 'user',
  is_active boolean not null default true,
  failed_login_attempts integer not null default 0,
  locked_until timestamptz,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  avg_rating numeric(3, 2) not null default 0,
  region_id uuid references public.regions(id) on delete set null,
  notes text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accessibility_checklist (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null unique references public.reviews(id) on delete cascade,
  ramp boolean not null default false,
  sidewalk boolean not null default false,
  sound_signaling boolean not null default false,
  tactile_floor boolean not null default false,
  disabled_parking boolean not null default false,
  elevator boolean not null default false,
  accessible_bathroom boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists places_region_id_idx on public.places(region_id);
create index if not exists places_created_by_idx on public.places(created_by);
create index if not exists reviews_place_id_idx on public.reviews(place_id);
create index if not exists reviews_user_id_idx on public.reviews(user_id);
create index if not exists accessibility_checklist_review_id_idx on public.accessibility_checklist(review_id);

create or replace view public.places_accessibility_level as
select
  id,
  name,
  avg_rating,
  case
    when avg_rating >= 4 then 'acessivel'
    when avg_rating >= 3 then 'intermediario'
    else 'critico'
  end as accessibility_level
from public.places;
