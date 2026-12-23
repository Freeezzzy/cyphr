-- The complete database schema of Cyphr.
-- Running it RESETS the database: every room, track and note is deleted (profiles stay).
-- Run it in the Supabase SQL Editor, or ask Claude to run it through the Supabase MCP.

-- Left over from the Miro clone this project started from.
drop table if exists board_members;
drop table if exists objects;
drop table if exists boards;

drop table if exists sounds;
drop table if exists suggestions;
drop table if exists notes;
drop table if exists tracks;
drop table if exists room_members;
drop table if exists rooms;

-- Everyone who has logged in once. Supabase keeps the login itself in auth.users;
-- this table holds what the app shows, and lets us find people by email.
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null unique,
  name       text not null,
  avatar_url text
);

-- A shared session. The tempo belongs to the whole room.
create table rooms (
  id         text primary key,
  name       text not null,
  bpm        integer not null default 100,
  created_at timestamptz not null default now()
);

-- n:m: a room has many members, a user is member of many rooms.
-- color_index is handed out once on joining and never changes, so a person keeps their color.
create table room_members (
  room_id     text not null references rooms(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  color_index integer not null,
  primary key (room_id, user_id),
  unique (room_id, color_index)
);

-- One instrument line. steps is its own length (polymeter). owner_id: null = free.
-- locked: only the owner changes it; everyone else can only suggest.
create table tracks (
  id       text primary key,
  room_id  text not null references rooms(id) on delete cascade,
  name     text not null,
  sound    text not null,
  steps    integer not null default 16,
  position integer not null,
  owner_id uuid references profiles(id) on delete set null,
  locked   boolean not null default false
);

-- A note is identified by where it sits: two people setting the same step create one note.
create table notes (
  track_id text not null references tracks(id) on delete cascade,
  start    integer not null,
  pitch    integer not null default 60,
  length   integer not null default 1,
  velocity integer not null default 100,
  primary key (track_id, start, pitch)
);

-- A proposed change to one step of a locked track: wanted = true sets it, false clears it.
-- One suggestion per step; a newer one from someone else replaces it. The owner accepts or rejects.
create table suggestions (
  track_id text not null references tracks(id) on delete cascade,
  start    integer not null,
  pitch    integer not null default 60,
  wanted   boolean not null,
  user_id  uuid not null references profiles(id) on delete cascade,
  primary key (track_id, start, pitch)
);

-- A sound someone uploaded to a room. The file lies in Storage, bucket sounds, at <room_id>/<id>.
-- A track uses it by setting its sound to this id instead of a stock sound name.
create table sounds (
  id         text primary key,
  room_id    text not null references rooms(id) on delete cascade,
  name       text not null,
  owner_id   uuid references profiles(id) on delete set null,
  type       text not null,
  created_at timestamptz not null default now()
);

-- Only the backend (with the secret key) may read and write. Without policies,
-- the Data API gives nothing to anyone holding just the publishable key.
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_members enable row level security;
alter table tracks enable row level security;
alter table notes enable row level security;
alter table suggestions enable row level security;
alter table sounds enable row level security;

-- New Supabase projects no longer expose new tables to the Data API by default.
-- Only the backend (secret key = service_role) gets access; anon and authenticated get none.
grant select, insert, update, delete on profiles, rooms, room_members, tracks, notes, suggestions, sounds to service_role;

-- The files of uploaded sounds. Private: only the backend reads and writes them, for room members.
insert into storage.buckets (id, name, public, file_size_limit)
values ('sounds', 'sounds', false, 10485760)
on conflict (id) do nothing;
