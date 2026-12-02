alter table pois add column published_content LONGTEXT;
alter table pois add column pending_changes boolean not null default false;
