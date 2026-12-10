-- 紧急维修改成"出事直接派给供应商"（2026-12-10）。
-- emergency_report.status 新增 dispatched（已给供应商发派工邮件，等确认）/ confirmed（供应商确认了）。
-- 30 分钟内还是 open / dispatched 的才叫董事。
alter table fretgone.emergency_report add column if not exists vendor_name text;
alter table fretgone.emergency_report add column if not exists vendor_email text;
alter table fretgone.emergency_report add column if not exists confirmed_at timestamptz;
drop index if exists fretgone.emergency_report_open;
create index if not exists emergency_report_waiting on fretgone.emergency_report (status, created_at) where status in ('open', 'dispatched');
