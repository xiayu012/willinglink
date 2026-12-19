import assert from 'node:assert/strict';
import { memoryClock, settle, factsFor } from './memory.mjs';

assert.deepEqual(settle([{ id: 1, key: 'state', value: 'Nevada', certainty: 'guess' }, { id: 2, key: 'state', value: 'California', certainty: 'said' }, { id: 3, key: 'state', value: 'Texas', certainty: 'guess' }]), { state: 'California' });

const facts = [], actions = [], sent = [];
let row = { id: 7, channel: 'email', sender: 'Ana <ana@x.com>', body: 'We are in Austin, Texas. No election for two years.' };
const sql = (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('update fretgone.intake_message set facts_at')) { const r = row; row = null; return Promise.resolve(r ? [r] : []); }
  if (q.includes('from fretgone.community_fact')) return Promise.resolve([...facts].reverse());
  if (q.startsWith('insert into fretgone.community_fact')) { facts.push({ id: facts.length + 1, community: v[0], key: v[1], value: v[2], quote: v[3], source: v[4], certainty: v[5], private: v[6] }); return Promise.resolve([]); }
  if (q.startsWith('insert into fretgone.community_profile')) return Promise.resolve([{ token: 'tok' }]);
  if (q.startsWith('insert into fretgone.community_action')) { actions.push({ kind: v[1], detail: v[2] }); return Promise.resolve([]); }
  if (q.includes("kind='message'")) return Promise.resolve([{ n: actions.filter(a => a.kind === 'message').length }]);
  if (q.includes('from fretgone.ai_spend')) return Promise.resolve([{ usd: 0 }]);
  return Promise.resolve([]); // 认不出小区：按个人建档
};
const request = async (url, init) => {
  const body = JSON.parse(init.body);
  const react = body.messages[0].content.includes('New facts arrived');
  const content = react ? '{"message":"Texas owners can ask for an election.","team":""}'
    : '{"state":"Texas","facts":[{"key":"last_election","value":"two years ago","quote":"No election for two years"}]}';
  return { ok: true, json: async () => ({ choices: [{ message: { content } }], usage: {} }) };
};
await memoryClock({ sql, apiKey: 'k', send: async (to, m) => sent.push({ to, ...m }), request });
assert.deepEqual(facts.map(f => f.key), ['state', 'last_election']);
// 邮件里只有回信的那个 AI 开口：查到的只记下，不另寄一封
assert.deepEqual(actions.map(a => a.kind), ['profile', 'found']);
assert.equal(sent.length, 0);
// 别人看不到私人的事实
assert.equal(await factsFor(sql, 'ana@x.com'), 'last_election: two years ago (said)\nstate: Texas (said)');
facts[1].source = 'someone@else.com';
assert.equal(await factsFor(sql, 'ana@x.com'), 'state: Texas (said)');
// 短信照旧：一天最多主动说一句
row = { id: 8, channel: 'sms', sender: '+15125550134', body: 'We are in Austin, Texas. No election for two years.' };
facts.length = 0;
await memoryClock({ sql, apiKey: 'k', send: async (to, m) => sent.push({ to, ...m }), request });
assert.equal(sent[0].to, '+15125550134');
assert.match(sent[0].body, /\?c=tok/);
const { uncited, whole } = await import('./memory.mjs');
assert.deepEqual(uncited('See Property Code §209.014.', ['Sec. 209.014. MANDATORY ELECTION']), []);
assert.deepEqual(uncited('See §209.00593.', ['Sec. 209.014']), ['209.00593']);
assert.equal(whole('One. Two is long', 8), 'One.');
console.log('memory tests passed');
