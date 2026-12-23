-- Patterns and the song playlist, for a database that already has rooms.
-- Every room gets "Pattern 1" with all of its notes; the playlist starts empty.
-- (A fresh database simply runs schema.sql instead.)

create table patterns (
  id         text primary key,
  room_id    text not null references rooms(id) on delete cascade,
  name       text not null,
  creator_id uuid references profiles(id) on delete set null,
  bars       integer,
  position   integer not null,
  created_at timestamptz not null default now()
);

create table pattern_tracks (
  pattern_id text not null references patterns(id) on delete cascade,
  track_id   text not null references tracks(id) on delete cascade,
  steps      integer not null default 16,
  locked     boolean not null default true,
  primary key (pattern_id, track_id)
);

create table clips (
  id         text primary key,
  room_id    text not null references rooms(id) on delete cascade,
  pattern_id text not null references patterns(id) on delete cascade,
  lane       integer not null,
  bar        integer not null,
  user_id    uuid references profiles(id) on delete set null
);

insert into patterns (id, room_id, name, position)
select gen_random_uuid()::text, id, 'Pattern 1', 0 from rooms;

insert into pattern_tracks (pattern_id, track_id, steps, locked)
select p.id, t.id, t.steps, t.locked from tracks t join patterns p on p.room_id = t.room_id;

alter table notes add column pattern_id text references patterns(id) on delete cascade;
update notes n set pattern_id = p.id from tracks t join patterns p on p.room_id = t.room_id where t.id = n.track_id;
alter table notes alter column pattern_id set not null;
alter table notes drop constraint notes_pkey;
alter table notes add primary key (pattern_id, track_id, start, pitch);

alter table suggestions add column pattern_id text references patterns(id) on delete cascade;
update suggestions s set pattern_id = p.id from tracks t join patterns p on p.room_id = t.room_id where t.id = s.track_id;
alter table suggestions alter column pattern_id set not null;
alter table suggestions drop constraint suggestions_pkey;
alter table suggestions add primary key (pattern_id, track_id, start, pitch);

alter table tracks drop column steps;
alter table tracks drop column locked;

alter table patterns enable row level security;
alter table pattern_tracks enable row level security;
alter table clips enable row level security;
grant select, insert, update, delete on patterns, pattern_tracks, clips to service_role;
