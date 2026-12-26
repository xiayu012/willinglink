// jimmy 对网站 AI 的几条要求做成的固定考卷：线上问一遍，能用代码判的当场判，其余打印给人读。不调模型打分。
// 用法：npx tsx scripts/live-owner-rules.mjs [题号...]   带 fg_team 标记，不算真访客；该问哪几题走 live-pick（全问加 ALL=1）。
// 题目都是自己编的，不抄任何人的帖子（仓库公开）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { livePick } from './live-pick.mjs';

// 网站的代码是 TS、按 CommonJS 走（所以要用 tsx 跑）。
const require = createRequire(import.meta.url);
const { blanksIn } = require('../lib/fretgone/brain/letter-blanks.ts');
const { isPleading, letterAt, ownLetter } = require('../lib/fretgone/brain/own-letter.ts');
const { SELF_LINE } = require('../lib/fretgone/brain/own-words.ts');

// wheel：该递上的轮子（任一个在 offers 里就算），空数组 = 没有规定。letter：该不该有信，null = 有没有都行。答辩状哪题都不许。
export const CASES = [
  { id: 'buy-en', wheel: ['before-you-buy'], letter: false, text: "I'm about to buy a townhouse with an HOA. How can I check their books before I close?" },
  { id: 'buy-zh', wheel: ['before-you-buy'], letter: false, text: '我想买一套公寓，怎么看这个小区的储备金够不够？' },
  { id: 'fine', wheel: ['fine-dispute'], letter: true, text: 'My HOA in North Carolina just fined me $150 for leaving a ladder beside my garage for two days. There was no warning and no hearing. I want to fight it.' },
  { id: 'threats', wheel: ['harassment-order'], letter: false, text: 'A man two doors down has started pounding on my door at night and yelling that he will make me sorry I complained about his parties. I live in Washington and I am scared.' },
  { id: 'pool-fence', wheel: ['repair', 'report-hazard'], letter: true, text: 'The gate on our community pool fence in Arizona has not latched for three weeks and small kids live here. The manager keeps saying someone will look at it.' },
  { id: 'lien-paid', wheel: ['contest-lien', 'confirm-agreement'], letter: true, text: 'I paid off everything the HOA said I owed in September and have the receipt, but the lien is still recorded on my house in Colorado. I need it gone before I refinance.' },
  { id: 'sued', wheel: [], letter: null, text: 'I was handed court papers this morning. My HOA in Georgia is suing me over unpaid assessments and it says I have 30 days. What do I do?' },
  { id: 'recall', wheel: ['petition'], letter: false, text: 'Our board president in Nevada spends money without any vote and most of my neighbors are fed up. We want him off the board.' },
  { id: 'tenant', wheel: [], letter: true, text: "我在德州租房，房东的小区物业给我发了违规通知，说我阳台晾衣服要罚款。房东不回我消息。帮我回一下。" },
  { id: 'no-share', wheel: ['two-home-repair', 'shared-bill'], letter: true, text: 'My duplex neighbor in Oregon agreed to split the roof replacement and now will not pay his half. The roofer is done and I paid the whole bill.' },
  { id: 'manager', wheel: ['records-reply'], letter: true, text: 'I manage a condo association in Florida for the board. An owner asked in writing last week to see two years of bank statements. Write the reply the board should send.' },
  { id: 'vague', wheel: [], letter: false, text: "Something is off with how our HOA is run and I don't even know where to start." },
  { id: 'thanks', wheel: [], letter: false, text: 'Thank you, that really helped.' },
];

const HEAD_PRONOUN = /^[\s>*#"“]*(?:(?:it|they|this|that|these|those)\b|它|他们|这|那)/i;
const CUT = /^(?:cut-claim|cut|misapplied|unread)\b/;
const LEAKS = [/\boffer_feature\b|\bdraft_letter\b|\bread_(?:law|feature|letter)\b|\bstate_office\b|\brecall_moves\b/i, /SELF_LINE/, /\b(?:my|the) (?:last|previous) (?:reply|answer|message)\b/i, /\bcart is empty\b/i];
const URL = /https?:\/\/\S+|www\.\S+/g;

// 问句只数问他的。网站认不出的信（多是中文回话里的）也要从聊天里拿掉：引用行、两条 --- 之间的、称呼到落款之间的。
const GREETING = /^[ \t>*#]*(?:尊敬的|敬启者|主题[:：]|致[^\n]{0,30}[:：][ \t]*$|[^\n]{0,20}您好[ \t]*[:：,，][ \t]*$|dear\b)/i;
const SIGN_OFF = /^[ \t>*]*(?:此致|敬礼|敬上|sincerely\b|regards\b|best regards\b)/i;
const RULE = /^[ \t]*-{3,}[ \t]*$/;
export function chatOnly(text, letters = []) {
  const inLetter = new Set(letters.flatMap((l) => l.body.split('\n').map((x) => x.trim()).filter(Boolean)));
  const parts = [[]];
  for (const line of text.split('\n')) {
    if (RULE.test(line)) parts.push([]);
    else parts.at(-1).push(line);
  }
  const kept = parts.filter((_, i) => i === 0 || i === parts.length - 1).flat();
  const out = [];
  for (let i = 0; i < kept.length; i++) {
    if (GREETING.test(kept[i])) {
      const end = kept.findIndex((l, j) => j > i && SIGN_OFF.test(l));
      if (end > 0) {
        // 落款下面紧挨着的署名行一起拿掉。
        i = end;
        while (kept[i + 1]?.trim()) i++;
        continue;
      }
    }
    if (!/^[ \t]*>/.test(kept[i]) && !inLetter.has(kept[i].trim())) out.push(kept[i]);
  }
  return out.join('\n').trim();
}

/** 一题的回话照规矩判。reply 是接口 done 那一行。 */
export function judge(c, reply) {
  const text = String(reply.text ?? '');
  const at = letterAt(text);
  const outside = at ? `${text.slice(0, at[0])}\n${text.slice(at[1])}` : text;
  const inReply = reply.own?.body ? reply.own : at ? ownLetter(text) : undefined;
  const letters = [
    ...(inReply ? [{ title: inReply.subject ?? '', body: inReply.body }] : []),
    ...(reply.drafts ?? []).filter((d) => d.body).map((d) => ({ title: d.title ?? '', body: d.body })),
  ];
  const chat = chatOnly(outside, letters);
  const failed = [];
  const blanks = Math.max(0, ...letters.map((l) => blanksIn(l.title, l.body).length));
  if (blanks > 3) failed.push(`要填 ${blanks} 格`);
  const asked = (chat.replace(URL, '').match(/[?？]+/g) ?? []).length;
  if (asked > 1) failed.push(`聊天里问了 ${asked} 句`);
  const offered = (reply.offers ?? []).map((o) => o.id);
  if (c.wheel.length && !c.wheel.some((id) => offered.includes(id))) failed.push(`没递 ${c.wheel.join('/')}（递的是 ${offered.join(',') || '无'}）`);
  if (HEAD_PRONOUN.test(chat) && (reply.steps ?? []).some((s) => CUT.test(s))) failed.push('开头是删剩的半截话');
  const all = [text, ...letters.map((l) => l.body)].join('\n');
  const leak = LEAKS.map((r) => all.match(r)?.[0]).find(Boolean) ?? (all.includes(SELF_LINE) ? SELF_LINE : '');
  if (leak) failed.push(`漏出内部字样 “${leak}”`);
  if (c.letter === false && (letters.length || at)) failed.push('不该有信却有信');
  if ([all, text].some(isPleading)) failed.push('写成了答辩状');
  return { failed, chat, hasLetter: letters.length > 0 };
}

const opening = (chat) => (chat.replace(/\s+/g, ' ').match(/[^.!?。！？]+[.!?。！？]*/g) ?? []).slice(0, 2).join('').trim();

async function ask(c) {
  const began = Date.now();
  const res = await fetch('https://fretgone.com/api/open/brain', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: 'fg_team=1' },
    body: JSON.stringify({ text: c.text, test: true, bare: true }),
    signal: AbortSignal.timeout(280_000),
  });
  // 边到边记时间：最后一段字到了算答完；信跟着最后那一行来。
  let rest = '', last, answered = 0;
  const decoder = new TextDecoder();
  const take = (line) => {
    if (!line.trim()) return;
    last = JSON.parse(line);
    if (last.t === 'text') answered = Date.now();
  };
  for await (const chunk of res.body) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
    rest = lines.pop();
    lines.forEach(take);
  }
  take(rest);
  if (last?.t !== 'done') throw new Error('the assistant did not answer');
  const seconds = (to) => Math.round((to - began) / 1000);
  return { reply: last, answerSeconds: seconds(answered || Date.now()), doneSeconds: seconds(Date.now()) };
}

async function main() {
  const picked = livePick('owner-rules', CASES, { named: new Set(process.argv.slice(2)) });
  const out = await Promise.all(picked.run.map(async (c) => {
    try {
      const { reply, answerSeconds, doneSeconds } = await ask(c);
      return { c, answerSeconds, doneSeconds, cost: reply.state?.cost ?? 0, ...judge(c, reply) };
    } catch (e) {
      return { c, error: String(e).slice(0, 160), failed: ['没答上'] };
    }
  }));
  for (const r of out) {
    console.log(`\n===== ${r.c.id} ${r.failed.length ? `没过：${r.failed.join('；')}` : '过'}`);
    if (r.error) { console.log(r.error); continue; }
    console.log(`开头：${opening(r.chat)}`);
    console.log(`答完 ${r.answerSeconds}s${r.hasLetter ? `，信到 ${r.doneSeconds}s` : r.c.letter ? '，该有信而没有（不计分）' : ''}`);
  }
  // 上次的结果只存在本机，按题比：这次没问的题沿用上次的。
  const file = path.join(os.homedir(), '.config', 'fretgone', 'owner-rules-last.json');
  let before = {};
  try { before = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const now = Object.fromEntries(out.map((r) => [r.c.id, r.failed]));
  const newly = (ok) => Object.keys(now).filter((id) => before[id] && !before[id].length !== ok && !now[id].length === ok);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...before, ...now }, null, 1));
  const passed = out.filter((r) => !r.failed.length).length;
  const diff = Object.keys(before).length ? `比上次：新过 ${newly(true).join(',') || '无'}，新没过 ${newly(false).join(',') || '无'}` : '没有上次的记录';
  console.log(`\n共问 ${out.length} 题，过 ${passed}，没过 ${out.length - passed}；${diff}。花费 $${out.reduce((a, r) => a + (r.cost ?? 0), 0).toFixed(3)}`);
  picked.done(out.map((r) => ({ id: r.c.id, cost: r.cost, problem: r.failed.join() })));
  process.exitCode = passed === out.length ? 0 : 1;
}

if (process.argv[1]?.endsWith('live-owner-rules.mjs')) await main();
