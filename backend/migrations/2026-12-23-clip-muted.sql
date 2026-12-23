-- A clip muted with the mute tool of the playlist, as in FL Studio: it stays in the song but does
-- not sound. Part of the song, so it is the same for everyone.
alter table clips add column muted boolean not null default false;
