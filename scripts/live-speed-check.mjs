// 在线上网站量网站 AI 的快慢：人几秒看到第一个字、几秒答完、时间花在哪一步。
// 用法：node scripts/live-speed-check.mjs [每题几遍，默认 1]   一次几美分；带 fg_team 标记，不算真访客，也只有这样才返回计时。
import { livePick } from './live-pick.mjs';

const TIMES = Number(process.argv[2] || 1);
const ASKS = [
  { id: 'question', text: 'Can my HOA in Ohio fine me without a hearing?' },
  { id: 'letter', text: 'My HOA in Ohio, Maple Run, sent me a $100 fine. I got the notice on December 16 for leaving my trash bin out. Write the dispute letter now. I am Alex Kim, 14 Maple Run Lane.' },
  { id: 'hard', text: 'My condo board in Virginia ignored my written records request for a month. What can I do now?' },
];
async function ask(a) {
  const from = Date.now();
  const res = await fetch('https://fretgone.com/api/open/brain', { method: 'POST', headers: { 'content-type': 'application/json', cookie: 'fg_team=1' }, body: JSON.stringify({ text: a.text, test: true, channel: 'web' }), signal: AbortSignal.timeout(280_000) });
  const decoder = new TextDecoder();
  let rest = '';
  let first = 0;
  let pieces = 0;
  let done;
  for await (const chunk of res.body) {
    rest += decoder.decode(chunk, { stream: true });
    const rows = rest.split('\n');
    rest = rows.pop() ?? '';
    for (const row of rows.filter(Boolean)) {
      const d = JSON.parse(row);
      if (d.t === 'text') {
        pieces++;
        first ||= Date.now() - from;
      } else if (d.t === 'done') done = d;
    }
  }
  return { id: a.id, first: (first / 1000).toFixed(1), total: ((Date.now() - from) / 1000).toFixed(1), pieces, usd: done?.state?.cost, timing: done?.timing };
}
// 量快慢每次都得真问，不跳题；只受每天的花费上限管。
const picked = livePick('speed', ASKS, { all: true });
for (let i = 0; i < TIMES; i++) {
  const out = await Promise.all(picked.run.map((a) => ask(a).catch((e) => ({ id: a.id, error: String(e).slice(0, 100) }))));
  picked.done(out.map((r) => ({ id: r.id, cost: r.usd, problem: r.error })));
  for (const r of out)
    console.log(r.error ? `${r.id}: ${r.error}` : `${r.id}: first word ${r.first}s, finished ${r.total}s, ${r.pieces} pieces, $${r.usd}${r.timing ? `\n   ${JSON.stringify(r.timing)}` : ''}`);
}
