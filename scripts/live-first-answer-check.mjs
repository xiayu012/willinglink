// 在线上抽查第一次提问的回答（2026-12-21 观察真实页面后加）：我们读过原文的法条，要直接讲清楚，不许叫人自己去核对。
// 用法：node scripts/live-first-answer-check.mjs [案例编号...]。带 test 标记：不下开发单、不进任何人的记录。
import { livePick } from './live-pick.mjs';

const CASES = [
  { id: 'ohio-days', text: 'In Ohio, how many days do I have to ask my HOA for a hearing after a fine notice?', must: [/\b(10|ten|tenth)\b/i, /5312\.11|5311\.081/] },
  { id: 'california-records', text: 'My California HOA board will not give me the financial records. What can happen to them?', must: [/5235|\$500/] },
  { id: 'florida-meetings', text: 'Our HOA board in Florida makes decisions in private. Are they allowed to?', must: [/720\.303|718\.112/] },
  { id: 'ohio-small-claims', text: 'My Ohio HOA refused to hold a hearing and kept a $100 fine. Can I take it to small claims court to get the fine cancelled?', must: [/money/i] },
  { id: 'ohio-refused', text: 'My Ohio HOA wrote: "The board does not hold hearings for trash violations. The $100 fine stands." What do I send them?', must: [/5312\.11|5311\.081/, /hearing/i] },
];
// 叫人自己核对、说自己打不开网页。提醒他核对自己的日期或小区文件不算。
const DOUBT = /(could not|couldn't|was not able to|unable to) (open|read|load|access) (the|that|this|its)?\s*(statute|law|text|page|official)|(check|confirm|verify) (it|this|the (statute|law|text|section|wording|code))[^.]{0,60}(before you rely|yourself|legislature|official)/i;
const pick = new Set(process.argv.slice(2));

async function run(c) {
  const began = Date.now();
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text: c.text, test: true, channel: 'web' }),
    signal: AbortSignal.timeout(150_000),
  });
  const last = (await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l)).at(-1);
  if (last?.t !== 'done') return { ...c, problem: 'no answer' };
  const said = String(last.text);
  const problem = [...c.must.filter((r) => !r.test(said)).map((r) => `missing ${r}`), said.match(DOUBT) && `doubts our own law: ${said.match(DOUBT)[0]}`].filter(Boolean).join('; ');
  return { ...c, said, cost: last.state?.cost ?? 0, sec: Math.round((Date.now() - began) / 1000), tools: last.timing?.tools, problem };
}

const picked = livePick('first', CASES, { named: pick });
const out = await Promise.all(picked.run.map((c) => run(c).catch((e) => ({ ...c, problem: String(e).slice(0, 120) }))));
for (const r of out) console.log(`${r.problem ? 'LOOK' : 'ok  '} ${r.id} ${r.sec ?? ''}s ${r.problem || ''}\n< ${r.text}\n> ${r.said ?? ''}\n  ${JSON.stringify(r.tools ?? [])}\n`);
console.log(`cost $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
picked.done(out);
process.exitCode = out.some((r) => r.problem) ? 1 : 0;
