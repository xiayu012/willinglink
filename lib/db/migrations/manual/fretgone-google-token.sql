-- 谷歌授权令牌（目前只有 Meet 建会用）。授权回调写入，建会时读取，失效后重新授权覆盖。
create table if not exists fretgone.google_token (
  name text primary key,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
