-- Replace prompt-derived hashes with stable batch-local row identities.
-- Historical rows remain for audit, but have no row_number and are never reused.
alter table stream.import_item add column if not exists id uuid;
alter table stream.import_item add column if not exists row_number int;
update stream.import_item set id = gen_random_uuid() where id is null;
alter table stream.import_item alter column id set default gen_random_uuid();
alter table stream.import_item alter column id set not null;
alter table stream.import_item drop constraint if exists import_item_pkey;
alter table stream.import_item add constraint import_item_pkey primary key (id);
alter table stream.import_item drop column if exists fingerprint;
create unique index if not exists import_item_batch_row_uidx on stream.import_item (batch_id, row_number) where row_number is not null;
create index if not exists import_item_batch_row_lookup_idx on stream.import_item (batch_id, row_number);
