import assert from 'node:assert/strict';
import { askMissing, searchCode, think } from './brain.mjs';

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
spent = 5;
assert.equal(await think({ sql, apiKey: 'k', system: 's', user: 'u', answer: {}, purpose: 'test', request: async () => { throw new Error('should not be called'); } }), null);
assert.equal(await askMissing({ sql, apiKey: 'k', what: 'leak', where: '', phone: '' }), '');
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

// 任何人的话都回；不需要回时返回空串
{
  const { replyToMessage } = await import('./brain.mjs');
  const ask = (content) => replyToMessage({ sql, apiKey: 'k', channel: 'email', message: 'hi', fast: true, request: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content } }], usage: {} }) }) });
  spent = 0;
  assert.equal(await ask('{"reply":"Hello there."}'), 'Hello there.');
  assert.equal(await ask('{"reply":""}'), '');
  console.log('reply to anyone tests passed');
}
