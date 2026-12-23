-- 董事会选举凑票（2026-12-23）：接在联名请愿的两张表上，mode='election'。只加列，不改旧数据。
-- plan：邻居打算怎么投（come 亲自来 / proxy 签委托票 / ballot 寄选票）；proxy_on：签字委托票到手（或选票寄出）的日期；
-- proxy_copy_at：邻居发来过签字照片，等发起人核对；told_at 为空 = 还没告诉他最新安排；reminded_for：已为哪个会期催过。
alter table fretgone.special_meeting_petition add column if not exists meeting_place text;
alter table fretgone.special_meeting_petition add column if not exists proxy_holder text;
alter table fretgone.special_meeting_petition add column if not exists proxies_ok boolean;
alter table fretgone.special_meeting_petition add column if not exists first_meeting_on date;
alter table fretgone.special_meeting_petition add column if not exists sent_marks text[] not null default '{}';
alter table fretgone.special_meeting_signature add column if not exists plan text;
alter table fretgone.special_meeting_signature add column if not exists proxy_on date;
alter table fretgone.special_meeting_signature add column if not exists proxy_copy_at timestamptz;
alter table fretgone.special_meeting_signature add column if not exists told_at timestamptz;
alter table fretgone.special_meeting_signature add column if not exists reminded_for date;
