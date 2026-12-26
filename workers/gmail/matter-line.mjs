// 一件事从头到尾的一条线（jimmy 2026-12-26：“这个局面前前后后，也就是流程，给他积累成一个知识资产”）。
// 只读：把各功能各记各的那些表，按案号并成一条按时间排的线。不建表、不改数据；现在没有页面、没有模型读它。
// 每个来源一个文件，放在 workers/gmail/matter-line/，自动收齐，不用登记。一个来源读不出来只少那一段，整条线照出。
//
// 不写“成了”“没成”：没人知道，也不该这么分（jimmy 2026-12-26）。只写谁在什么时候做了什么，拿不准的标明靠得住几分。
// 不带人名、邮箱、正文：线上只有角色和动作，要看原文回各自的表。
import { readdirSync } from 'node:fs';

/** owner 业主；board 董事会、董事；manager 物业；other 小区外的人；office 政府、法院；us 我们的程序；unknown 认不出是谁。 */
export const WHO = ['owner', 'board', 'manager', 'other', 'office', 'us', 'unknown'];
/** hard 程序自己做的，或本人在页面上点的；mid 从来信里认的，可能认错；soft 一方自己说的。 */
export const SURE = ['hard', 'mid', 'soft'];

/** @typedef {{ at: string, day?: boolean, who: string, did: string, to?: string, facts?: Record<string, string | number | boolean>, sure: string }} Step at 是 ISO 时间；只知道哪一天的写 YYYY-MM-DD 并标 day */
/** @typedef {{ name: string, read: (db: any, ref: string) => Promise<Step[]> }} Source */

const DAY = /^\d{4}-\d\d-\d\d$/;
const MAIL = /[\w.+-]+@[\w-]+\.\w/;

/** 一步写得合不合规矩；不合的说出哪里不对。
 *  @param {Step} s */
export function flaw(s) {
  if (!WHO.includes(s.who)) return `who: ${s.who}`;
  if (s.to !== undefined && !WHO.includes(s.to)) return `to: ${s.to}`;
  if (!SURE.includes(s.sure)) return `sure: ${s.sure}`;
  if (!/^[a-z][a-z_]*$/.test(s.did)) return `did: ${s.did}`;
  if (s.day ? !DAY.test(s.at) : !/^\d{4}-\d\d-\d\dT/.test(s.at) || Number.isNaN(Date.parse(s.at))) return `at: ${s.at}`;
  if (/success|won|lost|fail(?:ed)?_case|resolved/.test(s.did)) return `did 不许写成没成: ${s.did}`;
  for (const [k, v] of Object.entries(s.facts ?? {})) {
    if (!['string', 'number', 'boolean'].includes(typeof v)) return `facts.${k}`;
    if (typeof v === 'string' && (MAIL.test(v) || v.length > 120)) return `facts.${k} 带了邮箱或正文`;
  }
  return '';
}

/** 排先后：只知道日子的排在那天的最前面；同一刻的按来源给的次序。
 *  @param {(Step & { from: string })[]} steps */
export const inOrder = (steps) => steps.map((s, i) => ({ s, i })).sort((a, b) => (a.s.at.slice(0, 10).localeCompare(b.s.at.slice(0, 10))) || (Number(Boolean(b.s.day)) - Number(Boolean(a.s.day))) || (a.s.day ? 0 : Date.parse(a.s.at) - Date.parse(b.s.at)) || a.i - b.i).map((x) => x.s);

/** @returns {Promise<Source[]>} */
export async function sources() {
  const dir = new URL('./matter-line/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.mjs') && !f.endsWith('.test.mjs')).sort();
  return Promise.all(files.map(async (f) => (await import(new URL(f, dir).href)).source));
}

/** @param {any} db @param {string} ref @param {Source[]} [from] */
export async function matterLine(db, ref, from) {
  /** @type {(Step & { from: string })[]} */
  const steps = [];
  /** @type {string[]} */
  const missing = [];
  for (const s of from ?? (await sources())) {
    try {
      for (const step of await s.read(db, ref)) {
        const bad = flaw(step);
        if (bad) missing.push(`${s.name}: ${bad}`);
        else steps.push({ ...step, from: s.name });
      }
    } catch (e) {
      missing.push(`${s.name}: ${e.message}`);
    }
  }
  return { ref, steps: inOrder(steps), missing };
}
