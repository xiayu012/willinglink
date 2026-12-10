-- 业主自己把请求发给物业（抄送我们）时为 true：物业回信业主已经收到，不再转发。
alter table fretgone.follow_up_case add column if not exists direct boolean not null default false;
