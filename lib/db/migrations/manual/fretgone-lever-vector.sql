-- 招的向量缓存（lib/fretgone/brain/levers/find.ts）：按招的文字算一次。只加表。
create table if not exists fretgone.lever_vector (
  hash text primary key,
  vec halfvec(512) not null,
  at timestamptz not null default now()
);
