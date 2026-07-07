create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  log_date date not null,
  pain_level int not null check (pain_level between 0 and 10),
  mood int not null check (mood between 0 and 10),
    anxiety int not null check (anxiety between 0 and 10),
    energy int not null check (energy between 0 and 10),
    sleep_hours numeric(4, 1) not null check (sleep_hours between 0 and 24),
    sleep_start_time time,
    wake_time time,
    bleeding_level int not null check (bleeding_level between 0 and 3),
    stress boolean not null default false,
    periods jsonb,
    notes text,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists pain_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  daily_log_id uuid references daily_logs(id) on delete set null,
  start_time timestamptz not null,
  trigger_time timestamptz,
  trigger_note text,
  duration_minutes int not null check (duration_minutes >= 0),
  pain_type text not null check (pain_type in ('sharp', 'dull', 'cramp', 'radiating')),
  created_at timestamptz not null default now()
);

create table if not exists pain_locations (
  id uuid primary key default gen_random_uuid(),
  pain_event_id uuid not null references pain_events(id) on delete cascade,
  zone_code text not null,
  pain_level int not null check (pain_level between 0 and 10),
  side text check (side in ('left', 'right', 'both', 'center', 'unknown')),
  created_at timestamptz not null default now()
);

create table if not exists pain_medication (
  id uuid primary key default gen_random_uuid(),
  pain_event_id uuid not null references pain_events(id) on delete cascade,
  medication_name text not null,
  dosage text,
  onset_time_minutes int check (onset_time_minutes >= 0),
  relief_score int check (relief_score between 0 and 10),
  created_at timestamptz not null default now()
);

create table if not exists supplement_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  notes text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists supplement_items (
  id uuid primary key default gen_random_uuid(),
  supplement_cycle_id uuid not null references supplement_cycles(id) on delete cascade,
  name text not null,
  dosage text,
  frequency text,
  time_of_day text,
  created_at timestamptz not null default now()
);

create table if not exists supplement_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  supplement_item_id uuid references supplement_items(id) on delete set null,
  event_date date not null,
  event_type text not null check (event_type in ('start', 'stop', 'adjust dosage')),
  old_dosage text,
  new_dosage text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists ovarian_tracking (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  measurement_date date not null,
  cyst_length_mm numeric(6, 2) not null check (cyst_length_mm >= 0),
  cyst_width_mm numeric(6, 2) not null check (cyst_width_mm >= 0),
  cyst_height_mm numeric(6, 2) not null check (cyst_height_mm >= 0),
  cyst_volume_ml numeric(8, 2) generated always as ((cyst_length_mm * cyst_width_mm * cyst_height_mm * 0.523) / 1000) stored,
  endometrial_thickness_mm numeric(5, 2) not null check (endometrial_thickness_mm >= 0),
  cycle_day int not null check (cycle_day > 0),
  same_hospital_device boolean not null default true,
  measurement_method text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists daily_logs_user_date_idx on daily_logs(user_id, log_date desc);
create index if not exists pain_events_user_start_idx on pain_events(user_id, start_time desc);
create index if not exists pain_locations_event_idx on pain_locations(pain_event_id);
create index if not exists ovarian_tracking_user_date_idx on ovarian_tracking(user_id, measurement_date desc);
