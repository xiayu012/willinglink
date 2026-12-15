-- 信息流场记板：看图的人说的原话、对着哪张图说的、说的是这张还是另一张（this / new / declined）。只新增表。
-- 2026-12-15 已在生产库执行。
create table if not exists stream.scene (
  id uuid primary key,
  visitor text not null,
  source uuid,
  words text,
  about text not null,
  created_at timestamptz not null default now()
);
create index if not exists scene_visitor_idx on stream.scene (visitor, created_at desc);
