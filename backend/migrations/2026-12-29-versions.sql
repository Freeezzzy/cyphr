-- Adds the versions of a room to an existing database. Changes and deletes nothing else.
-- Run it once in the Supabase SQL Editor (schema.sql contains the same, but RESETS everything).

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
