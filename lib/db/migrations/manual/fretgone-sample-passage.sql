-- 别的小区公开的章程、CC&R、规则（2026-12-22 jimmy：照法条那样给网站 AI 接上）。段落 + 语义向量，和 fretgone.law_passage 同一种切法、同一个模型。
-- 只是参考样本，绝不是用户自己的文件。由 GitHub 上的 CCR index 流程经 /api/fretgone/sample-index 写入。
create table if not exists fretgone.sample_passage (
  id text primary key,
  state text not null,
  doc text not null,
  name text not null,
  kind text not null default '',
  url text not null default '',
  body text not null,
  v halfvec(512) not null
);
create index if not exists sample_passage_state on fretgone.sample_passage (state);
