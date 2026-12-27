#!/usr/bin/env node
// 真实邮件端到端测试的小工具（2026-12-10）：用 AgentMail 上我们自己的测试邮箱扮演业主、邻居、董事、物业，
// 真的给 contact@fretgone.com 发信，再读回信。不在仓库里放任何密钥：
// AGENTMAIL_API_KEY 从环境变量读，没有就读 ~/.config/fretgone/agentmail.env。
//
// 用法：
//   node scripts/e2e-mail.mjs inboxes                       列出测试邮箱
//   node scripts/e2e-mail.mjs create <名字> [显示名]         新建 <名字>@agentmail.to
//   node scripts/e2e-mail.mjs send <邮箱> <主题> <正文>      正文里的 \n 会换行；正文写 @文件路径 则读文件
//   node scripts/e2e-mail.mjs replyall <邮箱> <主题> <正文> <收件人,…> [抄送,…]   模拟「全部回复」：发给别人并抄送
//   node scripts/e2e-mail.mjs wait <邮箱> <主题关键词> [秒]   等一封主题含关键词的新信，打印正文
//   node scripts/e2e-mail.mjs list <邮箱>                    最近 20 封
// <邮箱> 可以只写名字（fg-owner1），会补成 fg-owner1@agentmail.to。
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const API = 'https://api.agentmail.to/v0';
export const TO = 'contact@fretgone.com';

function apiKey() {
  if (process.env.AGENTMAIL_API_KEY) return process.env.AGENTMAIL_API_KEY.trim();
  try {
    const line = readFileSync(join(homedir(), '.config', 'fretgone', 'agentmail.env'), 'utf8').split(/\r?\n/).find(l => l.startsWith('AGENTMAIL_API_KEY='));
    if (line) return line.slice('AGENTMAIL_API_KEY='.length).trim();
  } catch {}
  throw new Error('Set AGENTMAIL_API_KEY or create ~/.config/fretgone/agentmail.env');
}

export async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${apiKey()}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${data.message || ''} ${data.fix || ''}`.trim());
  return data;
}

export const inboxId = (x) => (String(x).includes('@') ? String(x) : `${x}@agentmail.to`);
const enc = encodeURIComponent;

export const listInboxes = async () => (await call('GET', '/inboxes')).inboxes || [];
export const createInbox = (username, displayName) => call('POST', '/inboxes', { username, display_name: displayName || username });
export const listMessages = async (inbox, limit = 20) => (await call('GET', `/inboxes/${enc(inboxId(inbox))}/messages?limit=${limit}`)).messages || [];
export const getMessage = (inbox, id) => call('GET', `/inboxes/${enc(inboxId(inbox))}/messages/${enc(id)}`);
export const sendMail = (inbox, subject, text, to = TO, cc = []) => call('POST', `/inboxes/${enc(inboxId(inbox))}/messages/send`, { to: [].concat(to), ...(cc.length ? { cc } : {}), subject, text });

/** 等一封主题含 needle、且晚于 since 的信；返回完整信件（含 text）。 */
export async function waitFor(inbox, needle, { timeoutSec = 120, since = Date.now() - 600_000 } = {}) {
  const end = Date.now() + timeoutSec * 1000;
  while (Date.now() < end) {
    const hit = (await listMessages(inbox, 30)).find(m => !String(m.from || '').includes(inboxId(inbox)) && String(m.subject || '').includes(needle) && new Date(m.timestamp || m.created_at || 0).getTime() >= since);
    if (hit) return getMessage(inbox, hit.message_id);
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error(`No mail with "${needle}" in ${inboxId(inbox)} after ${timeoutSec}s`);
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const [cmd, a, b, c] = process.argv.slice(2);
  const body = (s) => (String(s || '').startsWith('@') ? readFileSync(s.slice(1), 'utf8') : String(s || '').replace(/\\n/g, '\n'));
  const out = (x) => console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 2));
  try {
    if (cmd === 'inboxes') out((await listInboxes()).map(i => i.inbox_id).join('\n'));
    else if (cmd === 'create') out((await createInbox(a, b)).inbox_id);
    else if (cmd === 'send') out((await sendMail(a, b, body(c))).message_id);
    else if (cmd === 'replyall') { const [, , , , d, e] = process.argv.slice(2); out((await sendMail(a, b, body(c), String(d).split(','), e ? String(e).split(',') : [])).message_id); }
    else if (cmd === 'wait') { const m = await waitFor(a, b, { timeoutSec: Number(c) || 120 }); out(`Subject: ${m.subject}\nFrom: ${m.from}\n\n${m.text || m.extracted_text || ''}`); }
    else if (cmd === 'list') out((await listMessages(a)).map(m => `${m.timestamp}  ${m.from}  ${m.subject}`).join('\n'));
    else out('Commands: inboxes | create <name> [display] | send <inbox> <subject> <body> | wait <inbox> <needle> [sec] | list <inbox>');
  } catch (e) { console.error(e.message); process.exit(1); }
}
