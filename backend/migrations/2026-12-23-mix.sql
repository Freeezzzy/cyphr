-- Volume and pan of each track, as the knobs of a channel in FL Studio.
-- volume: 0–100 (%), 80 by default so there is headroom; pan: -100 (left) to 100 (right).
alter table tracks add column volume integer not null default 80 check (volume between 0 and 100);
alter table tracks add column pan integer not null default 0 check (pan between -100 and 100);
