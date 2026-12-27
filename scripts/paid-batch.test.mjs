import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { paidBatch, Stop } from './paid-batch.mjs';

// 假网关：不联网、不花钱。
const world = ({ balance = 50, cost = 0.01, answer = (q) => (/no/.test(q) ? 'NO' : 'YES'), refuseAt = Number.POSITIVE_INFINITY } = {}) => {
  const w = { calls: 0 };
  w.request = async (url, init) => {
    if (String(url).endsWith('/credits')) return Response.json({ balance: String(balance) });
    w.calls++;
    if (w.calls >= refuseAt) return new Response('{}', { status: 402 });
    const q = JSON.parse(init.body).messages[0].content;
    return Response.json({ choices: [{ message: { content: answer(q) } }], usage: { cost } });
  };
  return w;
};
const yes = (item) => ({ item, want: 'YES', ok: (t) => t === 'YES' });
const exam = [yes('yes-1'), yes('yes-2'), { item: 'no-1', want: 'NO', ok: (t) => t === 'NO' }];
const fresh = () => fs.mkdtempSync(path.join(os.tmpdir(), 'paid-'));
const items = Array.from({ length: 20 }, (_, i) => `s${i}`);
const job = (w, dir, more = {}) =>
  paidBatch({ name: 't', items, id: (x) => x, body: (x) => ({ model: 'm', messages: [{ role: 'user', content: `v1 ${x}` }] }), exam, dir, token: 'x', request: w.request, log: () => {}, concurrency: 4, ...more });

{
  // 正常跑；再跑一次一分钱不花；点名重问只问那一条；改了问法才重考重问
  const dir = fresh();
  const w = world();
  const a = await job(w, dir);
  assert.equal(a.asked, 23);
  assert.equal(Object.keys(a.answers).length, 20);
  const b = await job(w, dir);
  assert.deepEqual([b.asked, b.reused, w.calls], [0, 20, 23]);
  await job(w, dir, { redo: ['s3'] });
  assert.equal(w.calls, 24);
  await job(w, dir, { body: (x) => ({ model: 'm', messages: [{ role: 'user', content: `v2 ${x}` }] }) });
  assert.equal(w.calls, 47);
}
{
  // 考题没过，不许全量
  const w = world({ answer: () => 'YES' });
  await assert.rejects(job(w, fresh()), (e) => e instanceof Stop && /考题错 1 道/.test(e.message));
  assert.equal(w.calls, 3);
  await assert.rejects(job(w, fresh(), { exam: exam.slice(0, 2) }), /考题至少 3 道/);
}
{
  // 余额不留底：低于 5 美元也照跑；超过上限、报不出价钱：不开工
  assert.equal((await job(world({ balance: 0.5 }), fresh())).asked, 23);
  const dear = world({ cost: 0.2 });
  await assert.rejects(job(dear, fresh(), { maxUsd: 2 }), /超过这批的上限/);
  assert.equal(dear.calls, 3);
  await assert.rejects(job(world({ cost: 0 }), fresh()), /估不出/);
}
{
  // 中途没钱：立刻停；已问到的都存下，充值后只补剩下的
  const dir = fresh();
  const w = world({ refuseAt: 11 });
  await assert.rejects(job(w, dir), /网关拒绝/);
  assert.ok(w.calls <= 14);
  const later = world();
  const r = await job(later, dir);
  assert.equal(r.reused + later.calls, 20);
  assert.ok(r.reused >= 6);
}
{
  // 脚本不许绕过这道闸直接调网关。名单里是立规矩之前就有的和非批量的，只能减少。
  const OLD = new Set([
    'scripts/review-web-build.mjs',
    'scripts/stream-mj-corpus.py',
    'scripts/stream-places.py',
    'scripts/paid-batch.mjs',
    // 替身（jimmy 2026-12-27）：不是批量脚本，是拦下网关请求、改用自己的 Claude 用量回答；
    // 只有向量在带钥匙时照常转发（逐次记在 result.json 的 notes，余额低于 0.20 美元不跑）。
    'scripts/stand-in/run.ts',
  ]);
  const root = path.resolve(import.meta.dirname, '..');
  const files = execFileSync('git', ['ls-files', 'scripts'], { cwd: root, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter((f) => /\.(mjs|js|ts|py|sh)$/.test(f) && !/\.test\./.test(f));
  const direct = files.filter((f) => !OLD.has(f) && fs.existsSync(path.join(root, f)) && fs.readFileSync(path.join(root, f), 'utf8').includes('ai-gateway.vercel.sh'));
  assert.deepEqual(direct, [], `批量调模型要走 scripts/paid-batch.mjs：${direct.join(', ')}`);
}
{
  // 联网搜索的来源网址（citations）跟答案一起存下
  const w = { request: async (url) => (String(url).endsWith('/credits') ? Response.json({ balance: '50' }) : Response.json({ choices: [{ message: { content: 'YES' } }], citations: ['https://example.gov/a'], usage: { cost: 0.01 } })) };
  const lead = (item) => ({ item, want: item, ok: (t) => t.startsWith('YES') });
  const r = await paidBatch({ name: 'c', items: ['x'], id: (x) => x, body: (x) => ({ model: 'm', messages: [{ role: 'user', content: x }] }), exam: [lead('a'), lead('b'), lead('c')], dir: fresh(), token: 'x', request: w.request, log: () => {} });
  assert.match(r.answers.x, /^YES\n\nSOURCES:\nhttps:\/\/example\.gov\/a$/);
}
console.log('paid batch tests passed');
