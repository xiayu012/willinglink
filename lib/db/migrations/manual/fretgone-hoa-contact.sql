-- 后台联系人：邮箱、所在州、是否董事（仅新增表）。用于在合适时机发一次审查功能推荐。
create table if not exists fretgone.hoa_contact (
  email text primary key,
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  is_board boolean not null default false,
  sources text[] not null default '{}',
  unsubscribe_token text unique not null,
  offered_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
