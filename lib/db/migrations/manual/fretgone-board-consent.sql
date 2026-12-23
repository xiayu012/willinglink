-- 董事会不开会签书面同意（2026-12-23）。只新增表。
-- stage: draft（发起人还没点发出）→ signing（各董事在签）→ meeting（有事项转会议）→ done；cancelled = 发起人撤回
create table if not exists fretgone.board_consent (
  ref text primary key,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  hoa_name text not null,
  bylaws_allow boolean not null default false,
  stage text not null default 'draft' check (stage in ('draft', 'signing', 'meeting', 'done', 'cancelled')),
  sign_by timestamptz not null,
  sign_by_text text not null,
  meet_at timestamptz not null,
  tz text not null,
  when_text text not null,
  meet_url text,
  phone text,
  sent_at timestamptz,
  settled_at timestamptz,
  closed_at timestamptz,
  marks text[] not null default '{}',
  test boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists board_consent_open on fretgone.board_consent (stage);

create table if not exists fretgone.board_consent_person (
  id text primary key,
  ref text not null references fretgone.board_consent (ref) on delete cascade,
  email text not null,
  name text,
  starter boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists board_consent_person_ref on fretgone.board_consent_person (ref);

create table if not exists fretgone.board_consent_item (
  id text primary key,
  ref text not null references fretgone.board_consent (ref) on delete cascade,
  n integer not null,
  kind text not null,
  text text not null,
  status text not null default 'open' check (status in ('open', 'signed', 'meeting', 'approved', 'rejected')),
  why text,                                   -- 为什么上会
  decided_at timestamptz
);
create index if not exists board_consent_item_ref on fretgone.board_consent_item (ref, n);

-- 签名和会上的投票都在这里；phase 分开，会前改主意可以重签，定了就不能改
create table if not exists fretgone.board_consent_answer (
  item_id text not null references fretgone.board_consent_item (id) on delete cascade,
  person_id text not null references fretgone.board_consent_person (id) on delete cascade,
  phase text not null check (phase in ('sign', 'vote')),
  answer text not null check (answer in ('yes', 'no', 'meet', 'abstain')),
  signed_name text not null,
  ip text,
  at timestamptz not null default now(),
  primary key (item_id, person_id, phase)
);
