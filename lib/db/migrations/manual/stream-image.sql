-- willinglink.com 信息流：提示词工厂出的真图（2026-12-14）。在 stream-recipe.sql 之后执行。
-- 图按作品编号存一份，/api/stream/img/<编号> 第一次被请求时才出图，之后从这里取（CDN 长缓存）。
create table if not exists stream.image (
  artifact_id uuid primary key references stream.artifact (id) on delete cascade,
  bytes bytea not null,
  mime text not null,
  created_at timestamptz not null default now()
);
create index if not exists image_created on stream.image (created_at desc);
