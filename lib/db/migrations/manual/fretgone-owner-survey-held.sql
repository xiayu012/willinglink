-- 征询里“先不署名，凑够几户再显示”（2026-12-24，workers/gmail/owner-survey.mjs 开头第 11 条）
alter table fretgone.owner_survey_answer add column if not exists held boolean not null default false;
