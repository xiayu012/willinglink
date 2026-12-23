// 一起定会费：聊天里说过的金额替他填好（2026-12-23 读帖，r/HOA 1pec54b 西弗吉尼亚联排小区：一年 480 要涨到 1,797，其中 797 进储备金）。
// 线上实测：他把每个数都说了，打开的页面却全空，还叫他“把金额填上”。
// 他多半按年说，页面按月收，换算由代码做；没说过的金额一律不要，免得替董事会定价。
const num = (/** @type {unknown} */ x) => { const m = String(x ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : 0; };
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const show = (/** @type {number} */ n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

/** 只留他说过的金额。said 是他说过的全部话。 */
export function saidAmounts(/** @type {string} */ amounts, /** @type {string} */ said) {
  const known = new Set([...said.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])));
  return amounts.split(/[;\n]+/).filter((x) => known.has(num(x.split('|')[0]))).map((x) => x.trim()).join('; ');
}

/** 填进页面的几档，按月。amounts 每档写成“金额 | 付什么 | 不付什么”，用分号隔开。他只说了一个新金额时，现在交的那一档也列上，业主才有得比。
 *  @returns {{ now: string, tiers: { cost: string, does: string, leaves: string }[] }} */
export function duesPrefill({ now = '', amounts = '', per = '' }) {
  const monthly = (/** @type {number} */ n) => (n ? show(Math.round((per === 'year' ? n / 12 : n) * 100) / 100) : '');
  const today = monthly(num(now));
  const tiers = amounts.split(/[;\n]+/).map((x) => x.split('|')).filter((x) => num(x[0])).map(([cost, does, leaves]) => ({ cost: monthly(num(cost)), does: t(does), leaves: t(leaves) }));
  if (today && tiers.length === 1 && tiers[0].cost !== today) tiers.push({ cost: today, does: '', leaves: '' });
  return { now: today, tiers: tiers.sort((a, b) => Number(a.cost) - Number(b.cost)).slice(0, 4) };
}
