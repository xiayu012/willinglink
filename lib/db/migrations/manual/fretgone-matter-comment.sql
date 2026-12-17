-- 事项页的意见（2026-12-17）：参与者在 /matter/<编号.签名> 页面上写的意见，会以邮件发给线上所有人，这里留一份记录。
-- author_name 是页面上自己填的（没验证）；sent_to 是当时发出的邮箱。
create table if not exists fretgone.matter_comment (
  id bigserial primary key,
  reference text not null,
  author_name text not null default '',
  body text not null,
  sent_to text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists matter_comment_ref on fretgone.matter_comment (reference, created_at);
