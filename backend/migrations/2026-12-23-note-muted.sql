-- A note muted with the mute tool of the piano roll, as in FL Studio: it stays in the pattern but does
-- not sound. Part of the pattern, so it is the same for everyone.
alter table notes add column muted boolean not null default false;
