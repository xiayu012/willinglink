-- 场记板的语音转文字：只记谁用了几秒，用来算每天的上限。声音和文字都不存。
create table if not exists stream.voice (
  id bigserial primary key,
  visitor text not null,
  net text,
  seconds int not null,
  created_at timestamptz not null default now()
);
create index if not exists voice_created on stream.voice (created_at);
