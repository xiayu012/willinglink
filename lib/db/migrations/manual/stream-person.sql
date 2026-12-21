-- 不登录也认得他（lib/stream/person/README.md）。只新增表，上线前先执行。

-- Face ID / 指纹的凭证。只有公钥，没有脸也没有指纹。
create table if not exists stream.passkey (
  id text primary key,
  visitor text not null,
  public_key bytea not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index if not exists passkey_visitor_idx on stream.passkey (visitor);

-- 发出去还没用的一次性口令
create table if not exists stream.passkey_challenge (
  challenge text primary key,
  visitor text not null,
  created_at timestamptz not null default now()
);

-- 每个编号最近一次来的样子，只用来猜“像不像某个老用户”。IP 只存打乱后的前半段。
create table if not exists stream.trace (
  visitor text primary key,
  net text,
  place text,
  model text,
  screen text,
  lang text,
  tz text,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index if not exists trace_net_idx on stream.trace (net);
create index if not exists trace_place_idx on stream.trace (place);

-- 密保题：拿某个人的图出的，一天之内同一套，免得多试几次比对出来。
create table if not exists stream.quiz (
  id uuid primary key default gen_random_uuid(),
  owner text not null,
  day date not null,
  rounds jsonb not null,
  created_at timestamptz not null default now(),
  unique (owner, day)
);
create table if not exists stream.quiz_try (
  id bigserial primary key,
  quiz uuid not null,
  owner text not null,
  visitor text not null,
  net text,
  right_ boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists quiz_try_recent_idx on stream.quiz_try (created_at desc);

-- 谁跟谁合在了一起，什么时候、靠什么认出来的
create table if not exists stream.merge (
  id bigserial primary key,
  from_visitor text not null,
  to_visitor text not null,
  how text not null,
  created_at timestamptz not null default now()
);
