-- 每个用户自己的资料架（章程、细则、规则手册）：按“架子编号”隔离，编号带签名只存在用户浏览器的会话里。
-- 只存切好的段落，九十天后过期；原文件不落库。
create table if not exists fretgone.user_shelf (
  shelf text not null,
  name text not null,
  idx int not null,
  body text not null,
  v halfvec(512) not null,
  expires_at timestamptz not null default now() + interval '90 days',
  primary key (shelf, name, idx)
);
create index if not exists user_shelf_shelf_idx on fretgone.user_shelf (shelf);
