// “各方各认各的事”里不碰网络、数据库和密钥的部分（2026-12-23）：每一行现在算什么、怎么说。浏览器里也用，所以不能引 violation-link.mjs。
import { t } from './owner-survey-count.mjs';

/** 页面上给人看的几步，网站 AI 读的也是这一份（features/defs/who-handles.ts）。改了页面上能做的事，这里一起改。 */
export const STEPS = [
  { title: 'List the matters and who is involved', text: 'Write one line for each separate matter and who you think should handle it, and add everyone involved: a landlord or leasing company, the association, a neighbor, an insurer. We email you one link. You can change everything until you send it, and no one is contacted before that.' },
  { title: 'Each one answers line by line', text: 'Everyone gets a private link. On each line they choose “I will handle it” with a date, or “Not mine” with the reason. Everyone on the page sees every answer. Anyone can add the person who really has to answer, such as the owner of a home they manage. Our AI assistant reminds the ones who are silent.' },
  { title: 'Lines no one takes go back to everyone', text: 'After the last day, or as soon as everyone has answered, all of them get one letter: who took which line, and the lines no one took with each reason side by side. They have seven more days to take the line or name the document that puts it on someone else.' },
  { title: 'Until it is done', text: 'When the date someone gave has passed, we ask them if it is done, and tell you if it is not. If a line still has no one, you get the full record to print: who was asked, what each one answered, and when.' },
];

/** 一个人怎么称呼：名字加身份；没有名字就只写身份。 */
export const label = (p) => (t(p.name) ? `${t(p.name)} (${t(p.part)})` : t(p.part));

/** 句子开头用：the leasing company 写成 The leasing company。 @param {string} x */
export const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

/**
 * 每一行现在的样子。done 办完了；taken 有人认；none 该答的都答了、没人认；waiting 还有人没答。
 * 发起人不答不算沉默：是他在问。
 * @typedef {{ id: string, who: string, by?: any, note: string }} Said
 * @typedef {{ id: string, n: number, text: string, think: string, done: boolean, takers: Said[], noes: Said[], silent: string[], state: 'done' | 'taken' | 'none' | 'waiting' }} Line
 * @param {any[]} items @param {any[]} people @param {any[]} answers @returns {Line[]}
 */
export function linesOf(items, people, answers) {
  return items.map((i) => {
    const mine = people.map((p) => ({ p, a: answers.find((x) => x.item_id === i.id && x.person_id === p.id) }));
    const takers = mine.filter((x) => x.a?.mine).map(({ p, a }) => ({ id: p.id, who: label(p), by: a.by_date, note: a.note }));
    const noes = mine.filter((x) => x.a && !x.a.mine).map(({ p, a }) => ({ id: p.id, who: label(p), note: a.note }));
    const silent = mine.filter((x) => !x.a && !x.p.starter).map(({ p }) => label(p));
    const think = people.find((p) => p.id === i.suggest);
    return { id: i.id, n: i.n, text: i.text, think: think ? label(think) : '', done: Boolean(i.done_at), takers, noes, silent, state: i.done_at ? 'done' : takers.length ? 'taken' : silent.length ? 'waiting' : 'none' };
  });
}

/** 还没有人认的几行。 */
export const loose = (lines) => lines.filter((l) => l.state === 'none' || l.state === 'waiting');

/** 日期 2027-01-08 写成 January 8, 2027；数据库给的可能是 Date。 */
export function plainDay(d) {
  const x = d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(x) ? new Date(`${x}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
}

/** 发起人在自己页面上现在能做什么，写进给他的短信里。 @param {string} stage */
export const starterCan = (stage) => ({
  draft: 'On your page you can change the list and the people, and then send it.',
  open: 'On your page you can see every answer, correct an email, add someone, mark a line done or stop it.',
}[stage === 'draft' ? 'draft' : 'open']);
