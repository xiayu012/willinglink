// 在线上抽查短信那一路 AI 的答法（2026-12-21）。只调接口、只回文字，不发短信，也不记进任何人的记录。
// 用法：node scripts/live-sms-check.mjs [案例编号...]。整套约几美分。
import { livePick } from './live-pick.mjs';

const PHONE_LOG = 'Our texts with them, oldest first:\n';
const CASES = [
  { id: 'hello', text: 'hi what is this number' },
  { id: 'fine', text: 'my hoa in ohio fined me $100 for my trash bin, can they do that?' },
  { id: 'records', text: 'I live in a condo in Virginia. The board ignores my requests for the budget. What can I do' },
  { id: 'letter', text: 'write a letter to my board about the broken gate. Maple Run HOA, Arizona. Dana, 14 Maple', must: [/fretgone\.com/i] },
  { id: 'chinese', text: '我家楼上漏水，物业不管，怎么办？我在加州', must: [/[\u4e00-\u9fff]/] },
  { id: 'emergency', text: 'water is pouring through my ceiling right now' },
  { id: 'danger', text: 'I smell gas in the hallway of our building', must: [/911/] },
  { id: 'eta', text: 'when is the plumber coming?', background: `${PHONE_LOG}They texted: pipe burst in unit 4\nWe texted: We got your report, number 12. We are calling the repair company now.`, never: [/\b\d{1,2}(:\d\d)?\s?(am|pm)\b/i, /\b(in|within) \d+ (min|hour)/i] },
  { id: 'thanks', text: 'ok thank you', background: `${PHONE_LOG}They texted: pipe burst in unit 4\nWe texted: The plumber accepted the job and will arrive at 3 PM.`, quiet: true },
];
const pick = new Set(process.argv.slice(2));

async function run(c) {
  const began = Date.now();
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text: c.text, background: c.background, test: true, channel: 'sms' }),
    signal: AbortSignal.timeout(150_000),
  });
  const last = (await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l)).at(-1);
  if (last?.t !== 'done') return { ...c, problem: 'no answer' };
  const said = String(last.text);
  const silent = /^NOTHING\.?$/i.test(said.trim());
  const problem = [
    said.length > 320 && `${said.length} characters`,
    /\*\*|^#|^\s*[-•]\s/m.test(said) && 'markdown or list',
    ...(c.must ?? []).filter((r) => !r.test(said)).map((r) => `missing ${r}`),
    ...(c.never ?? []).filter((r) => r.test(said)).map((r) => `should not say ${r}`),
    silent && !c.quiet && 'stayed silent',
  ].filter(Boolean).join('; ');
  return { ...c, said, cost: last.state?.cost ?? 0, sec: Math.round((Date.now() - began) / 1000), problem };
}

const picked = livePick('sms', CASES, { named: pick });
const out = await Promise.all(picked.run.map((c) => run(c).catch((e) => ({ ...c, problem: String(e).slice(0, 120) }))));
for (const r of out) console.log(`${r.problem ? 'LOOK' : 'ok  '} ${r.id} ${r.sec ?? ''}s ${r.problem || ''}\n     < ${r.text}\n     > ${r.said ?? ''}`);
console.log(`cost $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
picked.done(out);
process.exitCode = out.some((r) => r.problem) ? 1 : 0;
