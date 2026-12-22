-- 右下角的客服机器人：意见原样记下给老板看；每说一句只记一条“用过”，不记内容，用来算每天的上限。
create table if not exists stream.helper (
  id bigserial primary key,
  visitor text not null,
  kind text not null,
  text text,
  created_at timestamptz not null default now()
);
create index if not exists helper_day on stream.helper (created_at);
