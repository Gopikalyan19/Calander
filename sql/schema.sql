-- InternHub Calendar Full Schema
-- Run this complete file in Supabase SQL Editor.
-- This version is easy for HR/local testing and does NOT depend on auth.users.

create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('admin', 'hr', 'intern')) default 'intern',
  department text,
  status text not null check (status in ('active', 'inactive', 'onboarding')) default 'active',
  profile_image text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text not null check (event_type in ('meeting', 'task', 'deadline', 'review')) default 'task',
  category text not null check (category in ('planning', 'research', 'build', 'review', 'docs', 'reminders')) default 'build',
  start_time timestamptz not null,
  end_time timestamptz,
  meeting_link text,
  priority text check (priority in ('low', 'medium', 'high', 'urgent')) default 'medium',
  location text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists event_assignees (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references calendar_events(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'in_progress', 'completed', 'cancelled')) default 'pending',
  remarks text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(event_id, user_id)
);

create index if not exists idx_profiles_email on profiles(email);
create index if not exists idx_calendar_events_start_time on calendar_events(start_time);
create index if not exists idx_event_assignees_user_id on event_assignees(user_id);
create index if not exists idx_event_assignees_event_id on event_assignees(event_id);

-- Backend uses service_role key, so it can access tables securely.
-- Keep RLS enabled to prevent public/anon direct access from frontend.
alter table profiles enable row level security;
alter table calendar_events enable row level security;
alter table event_assignees enable row level security;

-- Demo profiles for local testing. You can edit/add more interns later.
insert into profiles (full_name, email, role, department, status)
values
('HR Manager', 'hr@innerwhispers.in', 'hr', 'Human Resources', 'active'),
('Intern User', 'intern@innerwhispers.in', 'intern', 'Development', 'active'),
('Frontend Intern', 'frontend@innerwhispers.in', 'intern', 'Frontend', 'active'),
('Backend Intern', 'backend@innerwhispers.in', 'intern', 'Backend', 'active')
on conflict (email) do update set
  full_name = excluded.full_name,
  role = excluded.role,
  department = excluded.department,
  status = excluded.status,
  updated_at = now();
