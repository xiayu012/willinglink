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
};
const run = async (ids, content, site = null) => {
  const sent = [], asked = [], logged = [], siteAsked = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    if (q.startsWith('update fretgone.intake_message')) return Promise.resolve(ids.map((id, i) => ({ id: i, source_ref: id, sender: boxes[id].payload.headers[0].value, created_at: new Date(i) })));
    if (q.includes('count(*)::int as n')) return Promise.resolve([{ n: 0 }]);
    if (q.startsWith('select 1 from fretgone.emergency_plan')) return Promise.resolve([]);
    if (q.includes('from fretgone.ai_spend')) return Promise.resolve([{ usd: 0 }]);
    if (q.startsWith('insert')) { logged.push(v); return Promise.resolve([]); }
    return Promise.resolve([]);
  };
  const api = async (path) => (path.startsWith('/messages?q=') ? { messages: [{ id: 'in1' }, { id: 'old' }] } : boxes[decodeURIComponent(path.split('/')[2].split('?')[0])]);
  const request = async (url, init) => {
    if (String(url).includes('/api/open/brain')) {
      const b = JSON.parse(init.body);
      siteAsked.push(b);
      return site ? { ok: true, text: async () => `${JSON.stringify({ t: 'text', piece: 'x' })}\n${JSON.stringify({ t: 'done', drafts: [], ...site })}\n` } : { ok: false, status: 503 };
    }
    asked.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ choices: [{ message: { content } }], usage: {} }) }; };
  await emailAiClock({ sql, api, bodyOf: async (p) => Buffer.from(p.body.data, 'base64url').toString(), send: async (to, m) => sent.push({ to, ...m }), apiKey: 'k', mailbox: 'contact@fretgone.com', request });
  return { sent, asked, siteAsked };
};

// 有话要补就发，AI 看得到之前我们发过什么
{
  const { sent, asked } = await run(['in1'], '{"reply":"No fee for you."}');
  assert.equal(sent[0].to, 'ana@x.com');
  assert.equal(sent[0].subject, 'Re: Question');
  assert.match(sent[0].body, /No fee for you\.\n\nFretGone AI assistant/);
  assert.match(asked[0].messages[1].content, /We sent \(Your plan\):\nWe got your plan\./);
}
// 不用补就不发；自动回复、只抄送我们的不进模型
assert.equal((await run(['in1'], '{"reply":""}')).sent.length, 0);
assert.equal((await run(['auto', 'cc'], '{"reply":"x"}')).asked.length, 0);
// 和网站同一个 AI：往来递过去，写好的信附在回信下面，没有信文的功能给链接
{
  const { sent, asked, siteAsked } = await run(['in1'], '{"reply":"local"}', { text: 'Here is your letter.', drafts: [{ title: 'Get a repair done', href: '/#repair-preview', subject: 'Repair request', body: 'To the Board' }, { title: 'Dispute an HOA fine', href: '/#fine-dispute-preview' }] });
  assert.equal(asked.length, 0);
  assert.equal(siteAsked[0].channel, 'email');
  assert.match(siteAsked[0].background, /We sent \(Your plan\):\nWe got your plan\./);
  assert.match(sent[0].body, /^Here is your letter\.\n\n----- Letter: Get a repair done -----\nSubject: Repair request\n\nTo the Board\n\nDispute an HOA fine: https:\/\/fretgone\.com\/#fine-dispute-preview\n\nFretGone AI assistant$/);
}
// 它觉得不用回就不回；有人危险先写 911
assert.equal((await run(['in1'], '{"reply":"x"}', { text: 'NOTHING' })).sent.length, 0);
console.log('email ai tests passed');
