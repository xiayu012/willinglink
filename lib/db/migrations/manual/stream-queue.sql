-- 信息流生产队列（2026-12-14）：刷和生成分开。判断只负责往这里排单，后台按类型、公平地出图，
-- 出好的作品才进入可刷的库。只新增表，不改别的。
create table if not exists stream.job (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null unique references stream.artifact(id),
  visitor text not null,
  kind text not null default 'image',
  priority int not null default 0,
  status text not null default 'queued',
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists job_queue_idx on stream.job (status, kind, priority desc, created_at);
create index if not exists job_visitor_idx on stream.job (visitor, status);
