-- The complete database schema of Cyphr.
-- Running it RESETS the database: every room, track and note is deleted (profiles stay).
-- Run it in the Supabase SQL Editor, or ask Claude to run it through the Supabase MCP.

-- Left over from the Miro clone this project started from.
drop table if exists board_members;
drop table if exists objects;
drop table if exists boards;

drop table if exists messages;
drop table if exists clips;
drop table if exists sounds;
drop table if exists suggestions;
drop table if exists notes;
drop table if exists pattern_tracks;
drop table if exists patterns;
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
  -- The secret part of the invite link; null = nobody has asked for one yet.
  invite_token text unique,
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

-- One instrument line (channel) of the room, the same in every pattern. owner_id: null = free.
create table tracks (
  id       text primary key,
  room_id  text not null references rooms(id) on delete cascade,
  name     text not null,
  sound    text not null,
  position integer not null,
  owner_id uuid references profiles(id) on delete set null,
  -- The channel's knobs: volume 0–100 (%), pan -100 (left) to 100 (right).
  volume   integer not null default 80 check (volume between 0 and 100),
  pan      integer not null default 0 check (pan between -100 and 100)
);

-- A part of the song (e.g. "Drums", "Melodie"), placed in the playlist as clips.
-- bars: the length someone set; null = as long as its notes. creator_id gives it its color.
create table patterns (
  id         text primary key,
  room_id    text not null references rooms(id) on delete cascade,
  name       text not null,
  creator_id uuid references profiles(id) on delete set null,
  bars       integer,
  position   integer not null,
  created_at timestamptz not null default now()
);

-- A track within one pattern: its length in steps there (polymeter), and whether its owner
-- has locked it there (then the others only suggest). No row = 16 steps, locked.
create table pattern_tracks (
  pattern_id text not null references patterns(id) on delete cascade,
  track_id   text not null references tracks(id) on delete cascade,
  steps      integer not null default 16,
  locked     boolean not null default true,
  primary key (pattern_id, track_id)
);

-- A note is identified by where it sits: two people setting the same step create one note.
create table notes (
  pattern_id text not null references patterns(id) on delete cascade,
  track_id   text not null references tracks(id) on delete cascade,
  start      integer not null,
  pitch      integer not null default 60,
  length     integer not null default 1,
  velocity   integer not null default 100,
  -- Muted with the mute tool of the piano roll: it stays but does not sound.
  muted      boolean not null default false,
  primary key (pattern_id, track_id, start, pitch)
);

-- A proposed change to one step of a locked track in one pattern: wanted = true sets it, false clears it.
-- One suggestion per step; a newer one from someone else replaces it. The owner accepts or rejects.
create table suggestions (
  pattern_id text not null references patterns(id) on delete cascade,
  track_id   text not null references tracks(id) on delete cascade,
  start      integer not null,
  pitch      integer not null default 60,
  wanted     boolean not null,
  user_id    uuid not null references profiles(id) on delete cascade,
  primary key (pattern_id, track_id, start, pitch)
);

-- A pattern placed in the song: on a lane, from a bar on (both counted from 0), as long as the pattern.
-- user_id: who placed it, for its color. Everyone may place, move and remove clips.
create table clips (
  id         text primary key,
  room_id    text not null references rooms(id) on delete cascade,
  pattern_id text not null references patterns(id) on delete cascade,
  lane       integer not null,
  bar        integer not null,
  length     integer check (length between 1 and 1000),
  muted      boolean not null default false,
  user_id    uuid references profiles(id) on delete set null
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

-- What people write in a room. Without a target it is a chat message; with one it is a comment
-- on a track, a pattern or a clip. An answer has a parent_id and the same target as its parent.
-- Deleting the target or the parent deletes it as well.
create table messages (
  id          text primary key,
  room_id     text not null references rooms(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  text        text not null check (char_length(text) between 1 and 1000),
  track_id    text references tracks(id) on delete cascade,
  pattern_id  text references patterns(id) on delete cascade,
  clip_id     text references clips(id) on delete cascade,
  parent_id   text references messages(id) on delete cascade,
  -- Who marked the comment as done; null = open.
  resolved_by uuid references profiles(id) on delete set null,
  edited      boolean not null default false,
  created_at  timestamptz not null default now(),
  check (num_nonnulls(track_id, pattern_id, clip_id) <= 1)
);
create index messages_room on messages (room_id, created_at);

-- Only the backend (with the secret key) may read and write. Without policies,
-- the Data API gives nothing to anyone holding just the publishable key.
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_members enable row level security;
alter table tracks enable row level security;
alter table patterns enable row level security;
alter table pattern_tracks enable row level security;
alter table clips enable row level security;
alter table notes enable row level security;
alter table suggestions enable row level security;
alter table sounds enable row level security;
alter table messages enable row level security;

-- New Supabase projects no longer expose new tables to the Data API by default.
-- Only the backend (secret key = service_role) gets access; anon and authenticated get none.
grant select, insert, update, delete on profiles, rooms, room_members, tracks, patterns, pattern_tracks, notes, suggestions, clips, sounds, messages to service_role;

-- The files of uploaded sounds. Private: only the backend reads and writes them, for room members.
insert into storage.buckets (id, name, public, file_size_limit)
values ('sounds', 'sounds', false, 52428800)
on conflict (id) do nothing;
