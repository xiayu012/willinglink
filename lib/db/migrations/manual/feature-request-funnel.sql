-- 查看「一句话改工具」流水线哪一步用户不满意（只读查询，不是迁移；放这里方便找）。
-- 每一步走到的需求单数量，以及不满意信号：
select step, count(distinct ref) as requests
from fretgone.funnel_event
where flow = 'feature_request'
group by step
order by case step
  when 'received' then 1 when 'understood' then 2 when 'corrected' then 3 when 'confirmed' then 4
  when 'dispatched' then 5 when 'dispatch_blocked' then 6 when 'pr_open' then 7 when 'build_failed' then 8
  when 'live' then 9 when 'unhappy_after_live' then 10 when 'silent_understood' then 11 when 'silent_live' then 12 else 99 end;
-- 不满意的原话（理解错了、做出来不对）：
-- select ref, step, detail, created_at from fretgone.funnel_event
-- where flow = 'feature_request' and step in ('corrected', 'unhappy_after_live') order by created_at desc;
