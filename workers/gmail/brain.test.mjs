import assert from 'node:assert/strict';
import { converse, searchCode, think } from './brain.mjs';

const rows = [];
let spent = 0;
const sql = (strings, ...v) => {
  const q = strings.join('?');
  if (q.includes('sum(usd)')) return Promise.resolve([{ usd: spent }]);
  rows.push({ q, v });
  return Promise.resolve([]);
};
const call = (name, args) => ({ id: name, type: 'function', function: { name, arguments: JSON.stringify(args) } });
const reply = (tool_calls) => ({ ok: true, json: async () => ({ choices: [{ message: { content: '', tool_calls } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }) });

// 看代码（假仓库）→ 报问题 → 交卷
{
  const seen = [];
  const script = [
    reply([call('search_code', { query: 'emergency vendor' })]),
    reply([call('report_to_team', { kind: 'bug', title: 't', detail: 'd' }), call('report_to_team', { kind: 'bug', title: 't2', detail: 'd' })]),
    reply([call('answer', { reply: 'hello' })]),
  ];
  const request = async (url, init) => {
    if (String(url).includes('api.github.com')) return { ok: true, json: async () => ({ tree: [{ type: 'blob', path: 'workers/gmail/emergency-repair.mjs', size: 10 }] }) };
    if (String(url).includes('raw.githubusercontent')) return { ok: true, text: async () => 'const emergency = vendor;' };
    seen.push(JSON.parse(init.body));
    return script.shift();
  };
  const out = await think({ sql, apiKey: 'k', system: 's', user: 'u', answer: { reply: { type: 'string' } }, tools: ['search_code', 'report_to_team'], purpose: 'test', request });
  assert.deepEqual(out, { reply: 'hello' });
  assert.match(seen[1].messages.at(-1).content, /emergency-repair\.mjs\n1: const emergency = vendor;/);
  assert.equal(rows.filter(r => r.q.includes('intake_message')).length, 1); // 一次对话只报一条
  assert.equal(rows.filter(r => r.q.includes('ai_spend')).length, 3); // 每次调用都记账
}
// 到了每天上限：不调模型
spent = 20;
assert.equal(await think({ sql, apiKey: 'k', system: 's', user: 'u', answer: {}, purpose: 'test', request: async () => { throw new Error('should not be called'); } }), null);
assert.deepEqual(await converse({ sql, apiKey: 'k', channel: 'email', message: 'hi' }), { reply: '', pass_on: '' });
spent = 0;
// 模型出错：返回 null，调用方照原来的做法
assert.equal(await think({ sql, apiKey: 'k', system: 's', user: 'u', answer: {}, purpose: 'test', request: async () => ({ ok: false, status: 500 }) }), null);
assert.equal(typeof searchCode, 'function');
console.log('brain tests passed');

// 一直查不交卷：最后一步不给工具，用查到的材料要答案
{
  const bodies = [];
  const request = async (url, init) => {
    if (String(url).includes('api.github.com')) return { ok: true, json: async () => ({ tree: [] }) };
    const body = JSON.parse(init.body);
    bodies.push(body);
    if (!body.tools) return { ok: true, json: async () => ({ choices: [{ message: { content: '{"reply":"final"}' } }], usage: {} }) };
    return reply([call('search_code', { query: 'emergency' })]);
  };
  assert.deepEqual(await think({ sql, apiKey: 'k', system: 's', user: 'u', answer: { reply: { type: 'string' } }, tools: ['search_code'], purpose: 'test', maxSteps: 3, request }), { reply: 'final' });
  assert.equal(bodies.length, 3);
  assert.match(bodies[2].messages.at(-1).content, /What you looked up[\s\S]*search_code/);
  console.log('brain final step tests passed');
}

// 渠道入口：返回要补的话和要带给另一方的话
{
  const ask = (content) => converse({ sql, apiKey: 'k', channel: 'email', message: 'hi', fast: true, request: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content } }], usage: {} }) }) });
  spent = 0;
  assert.deepEqual(await ask('{"reply":"Hello there.","pass_on":"gate code 12"}'), { reply: 'Hello there.', pass_on: 'gate code 12' });
  assert.deepEqual(await ask('{"reply":""}'), { reply: '', pass_on: '' });
  console.log('converse tests passed');
}

// 打开网页：内网和本机一律不开，跳转到内网也拦住
{
  const { openPage } = await import('./brain.mjs');
  const never = async () => { throw new Error('must not fetch'); };
  for (const bad of ['http://example.com', 'https://localhost/x', 'https://10.0.0.1/', 'https://169.254.169.254/latest', 'https://[::1]/', 'https://intranet/', 'https://db.internal/']) assert.equal(await openPage(bad, 0, never), 'That address cannot be opened.');
  const hop = async () => ({ status: 302, ok: false, headers: { get: () => 'https://127.0.0.1/' } });
  assert.equal(await openPage('https://example.com', 0, hop), 'That address cannot be opened.');
  const page = async () => ({ status: 200, ok: true, headers: { get: (k) => (k === 'content-type' ? 'text/html' : null) }, text: async () => '<style>x</style><p>Section 1.</p><p>Owners may petition.</p>' });
  assert.equal(await openPage('https://example.com/law', 0, page), 'Section 1.\nOwners may petition.');
  console.log('open page tests passed');
}

// 产品笔记：代码变了才重写，写好后每次对话带上
{
  const { refreshProductNotes, productNotes } = await import('./brain.mjs');
  const rows = [];
  const db = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('insert into fretgone.ai_product_notes')) { rows.push({ sha: v[0], notes: v[1], old: false }); return Promise.resolve([]); }
    if (q.includes('from fretgone.ai_product_notes')) return Promise.resolve(rows.slice(-1));
    if (q.includes('from fretgone.ai_spend')) return Promise.resolve([{ usd: 0 }]);
    return Promise.resolve([]);
  };
  const notes = 'Owners pay nothing for first use. '.repeat(5);
  const request = async (url) => (String(url).includes('/commits/main') ? { ok: true, text: async () => 'abc123' } : { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ notes }) } }], usage: {} }) });
  assert.equal(await refreshProductNotes({ sql: db, apiKey: 'k', request }), true);
  assert.equal(await refreshProductNotes({ sql: db, apiKey: 'k', request }), false);
  assert.equal(await productNotes(db), notes.trim());
  console.log('product notes tests passed');
}

// 规矩由代码保证：指令词不叫模型，搜索去个人信息，危险补 911，外面的公司看不到品牌名
{
  const { scrub } = await import('./brain.mjs');
  assert.equal(scrub('leak at unit 3B, call 415-555-0101 or ana@x.com'), 'leak at , call or');
  assert.equal(scrub('Colorado HOA receiver statute 38-33.3'), 'Colorado HOA receiver statute 38-33.3');
  spent = 0;
  let calls = 0;
  const ask = (message, extra = {}) => converse({ sql, apiKey: 'k', channel: 'email', message, fast: true, request: async () => { calls++; return { ok: true, json: async () => ({ choices: [{ message: { content: '{"reply":"FretGone noted it."}' } }], usage: {} }) }; }, ...extra });
  assert.deepEqual(await ask('YES'), { reply: '', pass_on: '' });
  assert.equal(calls, 0);
  assert.equal((await ask('I smell gas in the hall')).reply, 'Call 911 first if anyone is in danger. FretGone noted it.');
  assert.equal((await ask('who is this?', { outsider: true })).reply, 'the board noted it.');
  console.log('code guard tests passed');
}

{
  const { noFalseEta } = await import('./brain.mjs');
  assert.equal(noFalseEta("I'm passing it on. They're already on the way. Shut the valve.", 'We texted: Harbor has not confirmed yet.'), "I'm passing it on. Shut the valve.");
  assert.equal(noFalseEta('They are on their way.', 'We texted: Harbor Plumbing confirmed and is on it.'), 'They are on their way.');
  console.log('no false eta tests passed');
}
