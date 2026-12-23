-- How many bars a clip in the playlist lasts, as when its right edge is dragged in FL Studio.
-- null = as long as its pattern. Longer than the pattern repeats it, shorter cuts it off.
alter table clips add column length integer check (length between 1 and 1000);
