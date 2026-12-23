-- 请法院叫停工程时收照片和证人陈述（2026-12-23）：用违规案同一套人、链接和照片表，多两种身份。只放宽，不改已有数据。
-- asker：要去法院的业主；witness：看到的邻居。这种案子 stage = 'evidence'。
alter table fretgone.violation_person drop constraint if exists violation_person_role_check;
alter table fretgone.violation_person add constraint violation_person_role_check check (role in ('board', 'owner', 'neighbor', 'decider', 'asker', 'witness'));
