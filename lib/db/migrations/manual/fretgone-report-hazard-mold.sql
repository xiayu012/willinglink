-- 举报功能加一类“霉菌、潮湿”（2026-12-23，workers/gmail/mold-law.mjs）：只放宽 kind 允许的值，不动任何数据。先于代码上线。
begin;
alter table fretgone.hazard_report drop constraint hazard_report_kind_check;
alter table fretgone.hazard_report add constraint hazard_report_kind_check check (kind in ('water', 'sewage', 'fire', 'building', 'mold'));
commit;
