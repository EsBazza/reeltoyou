-- SHA-256 of the sender's private delete key. Null for letters sent before this existed.
alter table entries add column delete_key_hash text;
-- "abuse" is counted towards hiding; "about_me" comes from the person named and hides right away
alter table reports add column kind text not null default 'abuse' check (kind in ('abuse', 'about_me'));
