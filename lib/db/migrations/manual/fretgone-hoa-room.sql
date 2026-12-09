-- 每个 HOA 一个固定 Google Meet 会议室：同一批董事以后开会复用同一个链接、拨入号码和 PIN。
-- 谷歌对第三方应用创建的会议室：最后一次使用后 365 天才失效，所以超过 300 天没用就换新的。
create table if not exists fretgone.hoa_room (
  id uuid primary key default gen_random_uuid(),
  emails text[] not null,
  meet_url text not null,
  meet_phone text,
  meet_pin text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now()
);
create index if not exists hoa_room_emails on fretgone.hoa_room using gin (emails);
