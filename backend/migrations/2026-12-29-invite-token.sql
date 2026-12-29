-- The secret part of a room's invite link. null = nobody has asked for a link yet.
-- A new token replaces the old one, which makes the old link invalid.
alter table rooms add column invite_token text unique;
