-- Adds the chat and the comments to an existing database. Changes and deletes nothing else.
-- Run it once in the Supabase SQL Editor (schema.sql contains the same table, but RESETS everything).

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

-- As for every other table: only the backend (secret key) may read and write.
alter table messages enable row level security;
grant select, insert, update, delete on messages to service_role;
