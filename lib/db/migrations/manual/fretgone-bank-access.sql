-- 取回银行权限（仅新增表，不改旧表）。
begin;
create schema if not exists fretgone;
create table if not exists fretgone.bank_access_package (
  id uuid primary key,
  public_key text unique not null,
  fields jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists fretgone.bank_access_confirmation (
  package_id uuid not null references fretgone.bank_access_package(id) on delete cascade,
  name_key text not null,
  name text not null,
  title text not null default '',
  created_at timestamptz not null default now(),
  primary key (package_id, name_key)
);
commit;
