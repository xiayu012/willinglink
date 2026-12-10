-- 联名请愿多一种：联名信（2026-12-10 重读案例：投票前要求暂缓、公开合同、反对预算——要的是很多户签名的一封信，不是开会）。
-- mode: meeting（召开特别会议，有州法比例和期限）/ letter（联名信，没有法定比例；14 天没书面答复发跟进信）。
-- deadline：联名信要在某天之前送到（比如董事会投票日），提前两天提醒发起人；deadline_reminded_at 只提醒一次。
alter table fretgone.special_meeting_petition add column if not exists mode text not null default 'meeting';
alter table fretgone.special_meeting_petition add column if not exists deadline date;
alter table fretgone.special_meeting_petition add column if not exists deadline_reminded_at timestamptz;
