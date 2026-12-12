-- 2026-12-12 用户一句话改工具（workers/gmail/self-serve.mjs）。
-- community_feature：每个小区自己的功能开关（第 1 类改设置、第 3 类新功能都落在这里）。community 暂用方案编号。
create table if not exists fretgone.community_feature (
  community text not null,
  feature text not null,
  enabled boolean not null,
  set_by text,
  set_at timestamptz not null default now(),
  primary key (community, feature)
);
-- feature_request：认不出是设置改动的意见。status: received → confirmed → building → live → accepted
-- （TODO(auto-dev)：后几个状态的自动流转还没做）。
create table if not exists fretgone.feature_request (
  id bigserial primary key,
  community text not null,
  requester text not null,
  original_text text not null,
  understanding text,
  status text not null default 'received',
  feature text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
