-- 走通的一串（2026-12-24）：只记不用。只新增表。写入口 workers/gmail/path-run.mjs，只看用 scripts/path-runs.mjs。
create table if not exists fretgone.path_run (
  id bigserial primary key,
  conversation text not null,                    -- web:<浏览器号>
  cid text not null default '',                  -- 底稿里的对话编号
  started_at timestamptz not null default now(),
  situation jsonb,                               -- 处境，先空着
  steps jsonb not null default '[]',             -- 按先后追加的事实
  outcome text,
  unique (conversation, cid)
);
create index if not exists path_run_latest on fretgone.path_run (conversation, id);
