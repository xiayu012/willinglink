-- 出图改成异步投递：投给 RunPod 后记下它那边的任务号，画好由 webhook 回调。
alter table stream.job add column if not exists remote_id text;
create index if not exists job_running_idx on stream.job (status, started_at) where status = 'running';
