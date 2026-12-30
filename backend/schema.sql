-- The complete database schema of Cyphr.
-- Running it RESETS the database: every room, track and note is deleted (profiles stay).
-- Run it in the Supabase SQL Editor, or ask Claude to run it through the Supabase MCP.

-- Left over from the Miro clone this project started from.
drop table if exists board_members;
drop table if exists objects;
drop table if exists boards;

drop function if exists restore_version;
drop function if exists save_version;
drop table if exists versions;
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

-- The recorded sounds of the presets, one file per sound under its id (see backend/src/samples.ts). Private as well.
insert into storage.buckets (id, name, public, file_size_limit)
values ('presets', 'presets', false, 52428800)
on conflict (id) do nothing;

-- Saved states of a room, to go back to. content: its tracks, patterns, cells (pattern_tracks),
-- notes and clips as they were, as rows of those tables. automatic: the backup made before restoring.
create table versions (
  id         text primary key default gen_random_uuid()::text,
  room_id    text not null references rooms(id) on delete cascade,
  user_id    uuid references profiles(id) on delete set null,
  name       text not null check (char_length(name) between 1 and 60),
  automatic  boolean not null default false,
  bpm        integer not null,
  -- For the list, so it does not have to load the content.
  tracks     integer not null,
  patterns   integer not null,
  content    jsonb not null,
  created_at timestamptz not null default now()
);
create index versions_room on versions (room_id, created_at);
alter table versions enable row level security;
grant select, insert, update, delete on versions to service_role;

-- Saves the room as it is now. Returns the new id, or null if the room already has its 30 versions.
-- Of the automatic backups only the last 5 stay. Locking the room lets saves run one after the other.
create function save_version(p_room text, p_user uuid, p_name text, p_automatic boolean default false)
returns text language plpgsql set search_path = public as $$
declare
  v_bpm integer;
  v_content jsonb;
  v_id text;
begin
  select bpm into v_bpm from rooms where id = p_room for update;
  if not found then return null; end if;
  if not p_automatic and (select count(*) from versions where room_id = p_room and not automatic) >= 30 then return null; end if;
  select jsonb_build_object(
    'tracks',   (select coalesce(jsonb_agg(to_jsonb(t) order by t.position), '[]') from tracks t where t.room_id = p_room),
    'patterns', (select coalesce(jsonb_agg(to_jsonb(p) order by p.position), '[]') from patterns p where p.room_id = p_room),
    'cells',    (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from pattern_tracks c join patterns p on p.id = c.pattern_id where p.room_id = p_room),
    'notes',    (select coalesce(jsonb_agg(to_jsonb(n)), '[]') from notes n join patterns p on p.id = n.pattern_id where p.room_id = p_room),
    'clips',    (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from clips c where c.room_id = p_room)
  ) into v_content;
  insert into versions (room_id, user_id, name, automatic, bpm, tracks, patterns, content)
  values (p_room, p_user, p_name, p_automatic, v_bpm, jsonb_array_length(v_content->'tracks'), jsonb_array_length(v_content->'patterns'), v_content)
  returning id into v_id;
  delete from versions where room_id = p_room and automatic and id not in (
    select id from versions where room_id = p_room and automatic order by created_at desc limit 5);
  return v_id;
end $$;

-- Brings a room back to a version, after a backup of how it is now. All of it happens or nothing.
-- What still exists keeps its row, so its comments stay, and so do its owner and its locks.
-- What came after the version is deleted, with its comments and suggestions (on delete cascade).
-- p_melodic: the sounds that play any pitch; suggestions on other pitches of a drum would be invisible.
create function restore_version(p_room text, p_version text, p_user uuid, p_backup_name text, p_melodic text[])
returns boolean language plpgsql set search_path = public as $$
declare
  v versions;
begin
  perform 1 from rooms where id = p_room for update;
  select * into v from versions where id = p_version and room_id = p_room;
  if not found then return false; end if;
  perform save_version(p_room, p_user, p_backup_name, true);

  update rooms set bpm = v.bpm where id = p_room;
  delete from clips    where room_id = p_room and id not in (select x->>'id' from jsonb_array_elements(v.content->'clips') x);
  delete from patterns where room_id = p_room and id not in (select x->>'id' from jsonb_array_elements(v.content->'patterns') x);
  delete from tracks   where room_id = p_room and id not in (select x->>'id' from jsonb_array_elements(v.content->'tracks') x);

  -- A deleted track comes back to its owner of then; anyone whose profile is gone becomes "nobody".
  insert into tracks (id, room_id, name, sound, position, owner_id, volume, pan)
  select id, p_room, name, sound, position, (select p.id from profiles p where p.id = owner_id), volume, pan
  from jsonb_populate_recordset(null::tracks, v.content->'tracks')
  on conflict (id) do update set name = excluded.name, sound = excluded.sound, position = excluded.position, volume = excluded.volume, pan = excluded.pan
  where tracks.room_id = p_room;

  insert into patterns (id, room_id, name, creator_id, bars, position, created_at)
  select id, p_room, name, (select p.id from profiles p where p.id = creator_id), bars, position, created_at
  from jsonb_populate_recordset(null::patterns, v.content->'patterns')
  on conflict (id) do update set name = excluded.name, bars = excluded.bars, position = excluded.position
  where patterns.room_id = p_room;

  -- The lengths of then. A lock only comes back with its pattern or track, and only for the same owner.
  update pattern_tracks c set steps = 16 from patterns p where p.id = c.pattern_id and p.room_id = p_room;
  insert into pattern_tracks (pattern_id, track_id, steps, locked)
  select c.pattern_id, c.track_id, c.steps, c.locked or t.owner_id is distinct from (old.x->>'owner_id')::uuid
  from jsonb_populate_recordset(null::pattern_tracks, v.content->'cells') c
  join tracks t on t.id = c.track_id and t.room_id = p_room
  join patterns p on p.id = c.pattern_id and p.room_id = p_room
  join jsonb_array_elements(v.content->'tracks') old(x) on old.x->>'id' = c.track_id
  on conflict (pattern_id, track_id) do update set steps = excluded.steps;

  delete from notes n using patterns p where p.id = n.pattern_id and p.room_id = p_room;
  insert into notes (pattern_id, track_id, start, pitch, length, velocity, muted)
  select n.pattern_id, n.track_id, n.start, n.pitch, n.length, n.velocity, n.muted
  from jsonb_populate_recordset(null::notes, v.content->'notes') n
  join tracks t on t.id = n.track_id and t.room_id = p_room
  join patterns p on p.id = n.pattern_id and p.room_id = p_room;

  insert into clips (id, room_id, pattern_id, lane, bar, length, muted, user_id)
  select c.id, p_room, c.pattern_id, c.lane, c.bar, c.length, c.muted, (select p.id from profiles p where p.id = c.user_id)
  from jsonb_populate_recordset(null::clips, v.content->'clips') c
  on conflict (id) do update set pattern_id = excluded.pattern_id, lane = excluded.lane, bar = excluded.bar, length = excluded.length, muted = excluded.muted
  where clips.room_id = p_room;

  -- Suggestions that no longer fit: behind the end of the track, or on a pitch a drum does not have.
  delete from suggestions s using tracks t
  where t.id = s.track_id and t.room_id = p_room
    and (s.start >= coalesce((select c.steps from pattern_tracks c where c.pattern_id = s.pattern_id and c.track_id = s.track_id), 16)
      or (s.pitch <> 60 and t.sound <> all (p_melodic)));
  return true;
end $$;

-- Postgres lets everyone call a new function; here only the backend may.
revoke execute on function save_version(text, uuid, text, boolean) from public, anon, authenticated;
revoke execute on function restore_version(text, text, uuid, text, text[]) from public, anon, authenticated;
grant execute on function save_version(text, uuid, text, boolean) to service_role;
grant execute on function restore_version(text, text, uuid, text, text[]) to service_role;
