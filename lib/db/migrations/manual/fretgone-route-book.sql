-- 走法库（2026-12-26）：网站 AI 参考的“一件事前前后后怎么走”。只加表。
-- source：post:<帖子编号> 或 run:<我们自己走成的线>，不给模型看。
create table if not exists fretgone.route_book (
  source text primary key,
  ends_when text not null,
  steps text not null,
  vec halfvec(512) not null,
  at timestamptz not null default now()
);
