import { readFileSync } from 'node:fs';
import { formAttachments } from './hand-forms.mjs';
import { isPlanOpening } from './emergency-repair.mjs';
import assert from 'node:assert/strict';
import { emailAiClock } from './email-ai.mjs';

const b64 = (s) => Buffer.from(s).toString('base64url');
const mail = (from, to, subject, body, extra = {}) => ({
  labelIds: extra.sent ? ['SENT'] : [], internalDate: String(extra.at || 1),
  payload: { headers: [{ name: 'From', value: from }, { name: 'To', value: to }, { name: 'Subject', value: subject }, ...(extra.headers || [])], body: { data: b64(body) } },
});
const boxes = {
  in1: mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Question', 'Is there a fee?', { at: 3 }),
  old: mail('contact@fretgone.com', 'ana@x.com', 'Your plan', 'We got your plan.', { sent: true, at: 2 }),
  auto: mail('bot@x.com', 'contact@fretgone.com', 'Out of office', 'away', { headers: [{ name: 'Auto-Submitted', value: 'auto-replied' }] }),
  cc: mail('d@x.com', 'owner@x.com', 'Re: vote', 'ok'),
  viaService: mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Question', 'Is there a fee?', { headers: [{ name: 'List-Unsubscribe', value: '<mailto:u@x.com>' }] }),
  promo: { ...mail('news@shop.com', 'contact@fretgone.com', 'Big sale', 'Hire now'), labelIds: ['CATEGORY_PROMOTIONS'] },
};
// 存回答那张表（funnel_event 里 ai_email_answer 那几行）的假实现。
const answers = () => {
  const rows = [];
  const handle = (q, v) => {
    if (q.startsWith('insert') && v[0] === 'ai_email_answer') { rows.push({ id: rows.length + 1, ref: v[1], detail: v[2], step: 'ready' }); return []; }
    if (q.includes("set step = 'sending'")) { const r = rows.find((x) => x.ref === v[1] && x.step === 'ready'); if (!r) return []; r.step = 'sending'; return [r]; }
    if (q.includes("set step = 'sent' where id")) { rows.find((x) => x.id === v[0]).step = 'sent'; return []; }
    if (q.includes('set step = ?, detail = ?')) { Object.assign(rows.find((x) => x.id === v[2]), { step: v[0], detail: v[1] }); return []; }
    if (q.startsWith('select ref') && v[0] === 'ai_email_answer') return rows.filter((x) => x.step === 'ready');
    if (q.startsWith('select 1 as had')) return rows.some((x) => x.ref === v[1]) ? [{ had: 1 }] : [];
    return null;
  };
  return { rows, handle };
};

const run = async (ids, content, site = null, known = false, { n = 0, told = false } = {}) => {
  const sent = [], asked = [], logged = [], siteAsked = [], built = [];
  const store = answers();
  const sql = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    const stored = store.handle(q, v);
    if (stored) return Promise.resolve(stored);
    if (q.startsWith('update fretgone.intake_message')) return Promise.resolve(ids.map((id, i) => ({ id: i, source_ref: id, sender: boxes[id].payload.headers[0].value, created_at: new Date(i) })));
    if (q.includes('count(*)::int as n')) return Promise.resolve([{ n }]);
    if (q.includes("step = 'over_limit'")) return Promise.resolve(told ? [{}] : []);
    if (q.startsWith('select 1 from fretgone.emergency_plan')) return Promise.resolve([]);
    if (q.includes('information_schema.columns')) return Promise.resolve([{ table_name: 'repair_case', column_name: 'owner_email' }]);
    if (q.includes('from fretgone.ai_spend')) return Promise.resolve([{ usd: 0 }]);
    if (q.startsWith('insert into fretgone.feature_request')) { built.push(v); return Promise.resolve([{ id: 7 }]); }
    if (q.includes('select p.reference')) return Promise.resolve(known ? [{ reference: 'c1' }] : []);
    if (q.startsWith('insert')) { logged.push(v); return Promise.resolve([]); }
    return Promise.resolve([]);
  };
  sql.unsafe = async (q, [who]) => (/fretgone\."repair_case"/.test(q) && who === 'ana@x.com' ? [{ row: { reference: 'secretref', owner_email: 'ana@x.com', stage: 'waiting', state: 'Ohio', due_on: '2027-01-02', created_at: '2026-12-19T10:00:00Z' } }] : []);
  const api = async (path) => (path.startsWith('/messages?q=') ? { messages: [{ id: 'in1' }, { id: 'old' }] } : boxes[decodeURIComponent(path.split('/')[2].split('?')[0])]);
  const request = async (url, init) => {
    if (String(url).includes('/api/open/brain')) {
      const b = JSON.parse(init.body);
      siteAsked.push(b);
      return site ? { ok: true, text: async () => `${JSON.stringify({ t: 'text', piece: 'x' })}\n${JSON.stringify({ t: 'done', drafts: [], ...site })}\n` } : { ok: false, status: 503 };
    }
    asked.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ choices: [{ message: { content } }], usage: {} }) }; };
  await emailAiClock({ sql, api, bodyOf: async (p) => Buffer.from(p.body.data, 'base64url').toString(), send: async (to, m, files) => sent.push({ to, ...m, files }), apiKey: 'k', mailbox: 'contact@fretgone.com', waits: [0], request, formAttachments });
  return { sent, asked, siteAsked, built };
};

// 收信程序重启打断的回答：重来一次；正常走完的先记完成再寄，不寄两遍。
{
  const steps = [];
  const sqlFor = (lost) => { const store = answers(); return async (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    const stored = store.handle(q, v);
    if (stored) return stored;
    if (q.includes("set step = 'retried'")) return lost.map((ref) => ({ ref }));
    if (q.includes('set ai_checked_at = null')) { steps.push(`again ${v[0]}`); return []; }
    if (q.startsWith('update fretgone.intake_message')) return [{ id: 5, source_ref: 'in1', sender: 'ana@x.com', created_at: new Date() }];
    if (q.includes("'started', ?")) { steps.push(`started ${v[1]}`); return []; }
    if (q.includes("set step = 'finished'")) { steps.push(`finished ${v[1]}`); return []; }
    if (q.includes('count(*)::int as n')) return [{ n: 6 }];
    return [];
  }; };
  const go = (lost, send) => emailAiClock({ sql: sqlFor(lost), api: async () => boxes.in1, bodyOf: async () => 'Is there a fee?', send, apiKey: 'k', mailbox: 'contact@fretgone.com', waits: [0] });
  await go(['3'], async () => { steps.push('sent'); });
  assert.deepEqual(steps.slice(0, 4), ['again 3', 'started 5', 'finished 5', 'sent']);
}
// 到上限：当天第一次回固定短信、不问 AI；之后不再回。测试信箱只认确切地址，不受限。
{
  const first = await run(['in1'], '', { text: 'x' }, false, { n: 6 });
  assert.equal(first.siteAsked.length, 0);
  assert.equal(first.sent.length, 1);
  assert.equal(first.sent[0].subject, 'Re: Question');
  assert.match(first.sent[0].body, /^We have already answered six .*contact@fretgone\.com\.$/);
  assert.equal((await run(['in1'], '', { text: 'x' }, false, { n: 6, told: true })).sent.length, 0);
  boxes.zh = mail('Li <li@x.com>', 'contact@fretgone.com', '请问', '怎么收费？');
  assert.match((await run(['zh'], '', { text: 'x' }, false, { n: 6 })).sent[0].body, /^今天我们已经回复过您六封邮件/);
  boxes.t1 = mail('fg-owner1@agentmail.to', 'contact@fretgone.com', 'Question', 'Is there a fee?');
  boxes.t2 = mail('fg-owner10@agentmail.to', 'contact@fretgone.com', 'Question', 'Is there a fee?');
  assert.equal((await run(['t1'], '', { text: 'x' }, false, { n: 60 })).siteAsked.length, 1);
  assert.equal((await run(['t2'], '', { text: 'x' }, false, { n: 6 })).siteAsked.length, 0);
}
// 网站答不了：这封不补话，也没有第二个脑子抢着答
assert.equal((await run(['in1'], '')).sent.length, 0);
// 自动回复、只抄送我们的不问 AI
assert.equal((await run(['auto', 'cc'], '', { text: 'x' })).siteAsked.length, 0);
// 经群发服务发出的正常来信照样回；Gmail 归到推广的不回（2026-12-21）
assert.equal((await run(['viaService'], '', { text: 'Yes, there is.' })).siteAsked.length, 1);
assert.equal((await run(['promo'], '', { text: 'x' })).siteAsked.length, 0);
// 和网站同一个 AI：往来递过去，写好的信附在回信下面，没有信文的功能给链接
{
  const { sent, asked, siteAsked } = await run(['in1'], '', { text: 'Here is your letter.', drafts: [{ title: 'Get a repair done', href: '/#repair-preview', subject: 'Repair request', body: 'To the Board', cc: 'contact@fretgone.com' }, { title: 'Dispute an HOA fine', href: '/#fine-dispute-preview' }] });
  assert.equal(asked.length, 0);
  assert.equal(siteAsked[0].channel, 'email');
  // 正在跑的功能也递过去：只有进度和日期，没有内部编号
  assert.match(siteAsked[0].background, /Running now for them:\n- repair case: stage waiting, state Ohio, due on 2027-01-02, created at 2026-12-19\n/);
  assert.doesNotMatch(siteAsked[0].background, /secretref/);
  assert.match(siteAsked[0].background, /We sent \(Your plan\):\nWe got your plan\./);
  assert.match(sent[0].body, /^Here is your letter\.\n\nFretGone AI assistant\n\n----- Letter: Get a repair done -----\nSubject: Repair request\nCc: contact@fretgone\.com\n\nTo the Board\n\nDispute an HOA fine: https:\/\/fretgone\.com\/#fine-dispute-preview$/);
}
// 第零关：认得出小区的人才给“交去开发”；AI 交了才建单，认不出的人即使带回来也不建
{
  const site = { text: 'We are working on it.', build: { request: 'Send owners a monthly repair summary.', slug: 'monthly summary' } };
  const yes = await run(['in1'], '', site, true);
  assert.equal(yes.siteAsked[0].mayBuild, true);
  assert.deepEqual(yes.built[0].slice(0, 2), ['c1', 'ana@x.com']);
  const no = await run(['in1'], '', site, false);
  assert.equal(no.siteAsked[0].mayBuild, false);
  assert.equal(no.built.length, 0);
}
// 附件读成文字一起递过去
{
  boxes.in1.payload.parts = [{ filename: 'notice.txt', mimeType: 'text/plain', body: { data: b64('Fine $150 dated May 3'), size: 20 } }];
  const { siteAsked } = await run(['in1'], '', { text: 'ok' });
  assert.match(siteAsked[0].attached, /notice\.txt[\s\S]*Fine \$150 dated May 3/);
  delete boxes.in1.payload.parts;
}
// “告诉我们一声”那封（只发给 contact@ 的寄出信副本）：收信流程已经回了一句并开始计 14 天，AI 不再回第二封（2026-12-24）。
// 在这条线上回信提问的照常回。
{
  boxes.told = mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Fence request [FG-ES-x0xabc123]', 'To: clerk@city.gov\n\nPlease fix the light on our street by June.');
  boxes.ask = mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Re: We will check on your letter in 14 days [FG-ES-x0xabc123]', 'They called me. What should I say?');
  const told = await run(['told'], '', { text: 'x' });
  assert.equal(told.siteAsked.length, 0);
  assert.equal(told.sent.length, 0);
  assert.equal((await run(['ask'], '', { text: 'Ask them to put it in writing.' })).sent.length, 1);
}
// 它填了表：原件在这里填好作附件，信里说明是在我们服务器上填的；它没另外说话也照寄。
{
  const form = { file: 'fw001.pdf', name: 'FW-001.pdf', title: 'FW-001', values: {}, todo: 'Blank.' };
  const [one] = (await run(['in1'], '', { text: '', forms: [form] })).sent;
  assert.match(one.body, /^Your forms are below\.\n\nFretGone AI assistant\n\nAttached are the official forms with what you told us written in, done on our server[\s\S]*- FW-001\.pdf \(FW-001\): Blank\.$/);
  assert.deepEqual(one.files.map((f) => [f.filename, f.contentType, f.bytes.subarray(0, 5).toString()]), [['FW-001.pdf', 'application/pdf', '%PDF-']]);
}
// 它觉得不用回就不回；有人危险先写 911
assert.equal((await run(['in1'], '', { text: 'NOTHING' })).sent.length, 0);
console.log('email ai tests passed');

// 自写信放进邮件：给董事会的带追踪编号和抄送，给外人的不带。
const { ownBlock, askTheBrain: ask } = await import('./email-ai.mjs');
// 从邮件来的人开紧急维修：标题要收信程序认得，抄送我们；有旧信也不沿用跟进的案号。
{
  const start = ownBlock({ subject: 'Repairs with nobody on call', body: 'Dear Board,\nhttps://fretgone.com/board/plan/ab12cd34', watch: true, sendAs: { before: 'Emergency repair plan — ', after: ' [FG-EP-ab12cd34]', cc: 'contact@fretgone.com' } }, false, { subject: 'Old', tag: '[FG-ES-aaa111]' });
  const [, subject, cc] = /Subject: (.+)\nCc: (.+)\n/.exec(start);
  assert.ok(isPlanOpening(subject) && cc === 'contact@fretgone.com' && !start.includes('FG-ES'));
}
const toBoard = ownBlock({ subject: 'Gate fob', body: 'Dear Board,\nPlease turn it on.', watch: true, check: ['I paid on May 3.'] });
assert.match(toBoard, /^Before you send it[\s\S]*- I paid on May 3\.\n\n----- Your letter -----\nSubject: Gate fob \[FG-ES-[a-z0-9]{8}\]\nCc: contact@fretgone\.com\n\nDear Board,/);
assert.equal(ownBlock({ subject: 'Fence', body: 'Dear neighbor,\nHi.', watch: 'remind' }), '----- Your letter -----\nSubject: Fence\n\nDear neighbor,\nHi.');
// 同一条往来里重出的信沿用第一封的主题和案号；改写给外人的不沿用。
{
  const prior = { subject: 'Pool gate latch', tag: '[FG-ES-w3k4rcw4]' };
  const again = ownBlock({ subject: '[same subject as your earlier email]', body: 'To the Board,\nHi.', watch: true }, false, prior);
  assert.match(again, /\nSubject: Pool gate latch \[FG-ES-w3k4rcw4\]\nCc: contact@fretgone\.com\n/);
  assert.match(ownBlock({ subject: 'x', body: 'I ask again.', watch: 'remind' }, false, prior), /Pool gate latch \[FG-ES-w3k4rcw4\]/);
  assert.equal(ownBlock({ subject: 'Noise', body: 'Dear neighbor,\nHi.', watch: 'remind' }, false, prior), '----- Your letter -----\nSubject: Noise\n\nDear neighbor,\nHi.');
}
// 从我们发过的那封里认主题和案号，只认同一条往来的。
{
  boxes.in1.threadId = 't1';
  boxes.old = { ...mail('contact@fretgone.com', 'ana@x.com', 'Re: Gate', 'Here.\r\n\r\n----- Your letter -----\r\nSubject: Pool gate latch [FG-ES-w3k4rcw4]\r\nCc: contact@fretgone.com\r\n\r\nTo the Board', { sent: true, at: 2 }), threadId: 't1' };
  const site = { text: 'Here it is.', own: { subject: 'other', body: 'To the Board,\nHi.', watch: true } };
  assert.match((await run(['in1'], '', site)).sent[0].body, /Subject: Pool gate latch \[FG-ES-w3k4rcw4\]/);
  boxes.old.threadId = 't2';
  assert.match((await run(['in1'], '', site)).sent[0].body, /Subject: other \[FG-ES-(?!w3k4)/);
}
// 超时不重发；别的错照旧重试。
let calls = 0;
await ask({ text: 'x', background: '', waits: [0, 0, 0], request: async () => { calls++; throw Object.assign(new Error('slow'), { name: 'TimeoutError' }); } });
assert.equal(calls, 1);
calls = 0;
await ask({ text: 'x', background: '', waits: [0, 0, 0], request: async () => { calls++; throw new Error('down'); } });
assert.equal(calls, 3);
console.log('ok: email-ai own letter');

// 网站构建会打包到 email-ai.mjs 和收信程序以外的东西：它不许直接 import 用 pdfjs-dist 的填表模块（2026-12-27 上线构建因此失败）。
assert.doesNotMatch(readFileSync(new URL('./email-ai.mjs', import.meta.url), 'utf8'), /^import .*hand-forms/m);

// 部署重启那几种情形（2026-12-27：回信写好了，部署重启，没寄出去；同一发件人又回了个 YES，也就没人补）。
{
  const { emailAiClock: tick, releaseEmailAi } = await import('./email-ai.mjs');
  boxes.ask2 = mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Forms', 'Please send me the forms.');
  boxes.yes = mail('Ana <ana@x.com>', 'contact@fretgone.com', 'Re: Please check: Gate [FG-SL-0123456789]', 'yes\n\n> Here is your letter.');
  const world = ({ rows = [], lost = [], newer = [] } = {}) => {
    const store = answers(), log = [], sent = [];
    let asked = 0, hang;
    const sql = async (strings, ...v) => {
      const q = strings.join('?').replace(/\s+/g, ' ');
      const stored = store.handle(q, v);
      if (stored) return stored;
      if (q.includes("set step = 'retried'")) return lost.splice(0).map((ref) => ({ ref }));
      if (q.startsWith('select n.source_ref')) return newer.map((source_ref) => ({ source_ref }));
      if (q.includes('set ai_checked_at = null')) { log.push(`back ${v[0]}`); return []; }
      if (q.startsWith('update fretgone.intake_message')) return rows.splice(0);
      if (q.includes("set step = 'released'")) return [{ id: 1 }];
      if (q.includes('count(*)::int as n')) return [{ n: 0 }];
      return [];
    };
    sql.unsafe = async () => [];
    const request = async () => {
      asked++;
      if (hang) await hang;
      return { ok: true, text: async () => JSON.stringify({ t: 'done', drafts: [], text: 'Here is the answer.' }) };
    };
    const go = (more = {}) => tick({ sql, api: async (path) => (path.startsWith('/messages?q=') ? { messages: [] } : boxes[path.split('/')[2].split('?')[0]]), bodyOf: async (p) => Buffer.from(p.body.data, 'base64url').toString(), send: async (to, m) => { sent.push({ to, ...m }); }, apiKey: 'k', mailbox: 'contact@fretgone.com', waits: [0], request, formAttachments, ...more });
    return { store, log, sent, sql, go, asked: () => asked, hold: (p) => { hang = p; } };
  };
  const row = (id, source_ref, at) => ({ id, source_ref, sender: 'Ana <ana@x.com>', created_at: new Date(at) });
  // 最新那封是回 YES（邮件 AI 不接）：前面那封照样答。
  const two = world({ rows: [row(1, 'ask2', 1), row(2, 'yes', 2)] });
  await two.go();
  assert.equal(two.sent.length, 1);
  assert.equal(two.sent[0].subject, 'Re: Forms');
  // 被打断的那封：后来只有不归它的信，照样补；后来有它会接的信，就不补。
  const lost = world({ lost: ['1'], newer: ['yes'] });
  await lost.go();
  assert.deepEqual(lost.log, ['back 1']);
  const covered = world({ lost: ['1'], newer: ['ask2'] });
  await covered.go();
  assert.deepEqual(covered.log, []);
  // 明确没寄出去：回答留着，下一轮照寄，不再问；寄成以后不寄第二遍。
  const fail = world({ rows: [row(1, 'ask2', 1)] });
  await fail.go({ send: async () => { throw Object.assign(new Error('no'), { outcome: 'rejected' }); } });
  assert.equal(fail.store.rows[0].step, 'ready');
  await fail.go();
  await fail.go();
  assert.deepEqual([fail.asked(), fail.sent.length, fail.store.rows[0].step], [1, 1, 'sent']);
  // 寄没寄到说不准：不重寄。
  const unsure = world({ rows: [row(1, 'ask2', 1)] });
  await unsure.go({ send: async () => { throw Object.assign(new Error('?'), { outcome: 'unknown' }); } });
  await unsure.go();
  assert.deepEqual([unsure.asked(), unsure.sent.length, unsure.store.rows[0].step], [1, 0, 'sending']);
  // 正要停：手上认领了还没开始的放回去，不开新的。
  boxes.other = mail('Li <li@x.com>', 'contact@fretgone.com', 'Forms too', 'Please send me the forms.');
  const stop = world({ rows: [row(7, 'ask2', 2), { id: 8, source_ref: 'other', sender: 'Li <li@x.com>', created_at: new Date(1) }] });
  await stop.go({ stopping: () => stop.asked() > 0 });
  assert.deepEqual([stop.asked(), stop.log], [1, ['back 8']]);
  // 主机不给时间了：正在问的那封放回去。
  const slow = world({ rows: [row(9, 'ask2', 1)] });
  let done;
  slow.hold(new Promise((r) => { done = r; }));
  const running = slow.go();
  while (!slow.asked()) await new Promise((r) => setTimeout(r, 1));
  await releaseEmailAi(slow.sql);
  assert.deepEqual(slow.log, ['back 9']);
  done();
  await running;
  console.log('ok: email-ai restart');
}
