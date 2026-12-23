// 协会要求拆掉或改掉早就在那里的东西（棚子、围栏、露台、窗），多久之内必须起诉（2026-12-23 读帖时的全美查法；用词粗数约六百帖说到“这么多年都没人管”）。
// 有的州给协会的时间很短：科罗拉多一年，纽约、路易斯安那、佐治亚、密苏里两年。过了期限，协会还能写信，但很难靠法院逼人拆，这是业主本来就有的底气。
// 站在协会一边看：规矩要对大家一样，新董事会也可能真的刚看到。所以信里不说“你们管不着”，只问哪天知道的、凭什么还来得及；来不及就结案，等下次更换时再按现在的规矩办。
//
// 56 个辖区的记录在 law-sweeps/too-late-to-sue.mjs。只收两种：条文自己写明管土地限制的；上诉法院明说拿哪一条来管的（佛州、得州、北卡、阿拉巴马）。
//   没收的：爱达荷、俄克拉何马的法院说请求拆除是衡平诉讼、不受合同期限管；密苏里另有十年的判例（516.010），只引两年那条，它只管建筑的大小、高度、造价、位置；印第安纳十年、蒙大拿八年是一般合同期限，太长，用处不大。
//   起算点各州不同：佐治亚、密苏里从建成算，康涅狄格、加州、科罗拉多从知道或应当知道算，路易斯安那从看得出来算。佛州、得州、北卡、阿拉巴马的起算点有争议，信里只写年数。
// 只管起诉，不管罚款、会费和以后新做的东西；页面步骤里照实说。
import { fineToday } from './fine-dispute.mjs';

/** @type {Record<string, { years: number, law: string }>} */
const LIMITS = {
  Alabama: { years: 6, law: 'Alabama courts apply the six-year limit in Ala. Code §6-2-34(6) to lawsuits that enforce restrictive covenants (Bekken v. Greystone Residential Association, 2016).' },
  California: { years: 5, law: 'Under California Code of Civil Procedure §336(b), a lawsuit over the violation of a recorded restriction must be filed within five years after the association discovered the violation, or should have discovered it with reasonable diligence.' },
  Colorado: { years: 1, law: 'Under C.R.S. §38-33.3-123(2), a lawsuit to enforce a building restriction, or to compel the removal of a building or improvement because of one, must be filed within one year from the date the association knew, or with reasonable diligence should have known, of the violation.' },
  Connecticut: { years: 3, law: 'Under Conn. Gen. Stat. §52-575a, a lawsuit to enforce a recorded private restriction on the use of land must be filed within three years of when the association had actual or constructive knowledge of the violation.' },
  Florida: { years: 5, law: 'Florida courts apply the five-year limit in §95.11(2)(b), Florida Statutes, to lawsuits that enforce restrictive covenants, including a request to remove what was built (Fox v. Madsen, Fla. 4th DCA 2009).' },
  Georgia: { years: 2, law: 'Under O.C.G.A. §9-3-29, a lawsuit for breach of a covenant restricting land to certain uses must be filed within two years after the right of action accrues, and for a permanent fixture that is when it was put up.' },
  Louisiana: { years: 2, law: 'Under Louisiana Civil Code article 781, no action for an injunction or damages over the violation of a building restriction may be brought after two years from the start of a noticeable violation, and after that the property is freed of the restriction that was violated.' },
  Massachusetts: { years: 6, law: 'Under Massachusetts General Laws chapter 184, §23A, a lawsuit over a private restriction on setbacks, on the size or type of a structure, on an added porch, garage or similar addition, or on building materials must be started within six years after the work was completed.' },
  Missouri: { years: 2, law: 'Under Missouri Revised Statutes §516.095, a lawsuit over a covenant on the size, height, cost or location of buildings, including one to compel removal, must be started within two years after the building or visible improvement was completed.' },
  'New York': { years: 2, law: 'Under New York RPAPL §2001, a lawsuit to enforce a covenant about a structure, such as its location, size, height or purpose, must be started within two years after the structure was completed, even if the association did not know about it.' },
  'North Carolina': { years: 6, law: 'North Carolina courts apply the six-year limit in N.C. Gen. Stat. §1-50(a)(3) to lawsuits that enforce restrictive covenants (Karner v. Roy White Flowers, 1999).' },
  Texas: { years: 4, law: 'Texas courts apply the four-year limit in Tex. Civ. Prac. & Rem. Code §16.051 to lawsuits that enforce restrictive covenants (Malmgren v. Inverness Forest Residents Civic Club, 1998).' },
};
export const LIMIT_STATES = Object.keys(LIMITS);

// 建起来、留在那里的东西。停车、垃圾桶、狗叫这些每次都算新的一次，期限帮不上忙。
const BUILT = /\b(?:additions?|arbors?|awnings?|balcon(?:y|ies)|buildings?|carports?|decks?|dormers?|driveways?|fenc(?:e|es|ing)|garages?|gates?|gazebos?|patios?|pergolas?|pools?|porch(?:es)?|retaining walls?|roof(?:s|ing)?|sheds?|siding|skylights?|solar|structures?|sunrooms?|walls?|windows?)\b/i;
export const isBuilt = (/** @type {unknown} */ x) => BUILT.test(String(x ?? ''));

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30 };
/** 至少过了多少年。只写年份的，少算一年，宁可不引也不说错。看不懂就是 null。 */
export function yearsSince(/** @type {unknown} */ since, today = fineToday()) {
  const x = String(since ?? '').toLowerCase();
  const year = x.match(/\b(19\d\d|20\d\d)(?:s\b|\b)/);
  if (year) return /\b(?:19|20)\d\ds\b/.test(x) ? Number(today.slice(0, 4)) - Number(year[1]) - 10 : Math.max(0, Number(today.slice(0, 4)) - Number(year[1]) - 1);
  const n = x.match(/\b(\d{1,2}|[a-z]+)(?: or \w+)?\+? years?\b/);
  const count = n ? Number(n[1]) || WORDS[/** @type {keyof typeof WORDS} */ (n[1])] || 0 : 0;
  // “大约两年”可能不到两年：没说“超过”就少算半年。
  return count ? count - (/\b(?:over|more than|at least)\b|\d\+/.test(x) ? 0 : 0.5) : null;
}

const phrase = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
/** “2014”写成“since 2014”；“about 12 years”写成“for about 12 years”；自己带了介词的照用。 */
function sinceWords(/** @type {string} */ since) {
  const s = phrase(since);
  return /^(since|for|from|before|over|more than|at least)\b/i.test(s) ? s.replace(/^(over|more than|at least)\b/i, (w) => `for ${w.toLowerCase()}`).replace(/^\w/, (c) => c.toLowerCase()) : /\byears?\b/i.test(s) ? `for ${s}` : `since ${s}`;
}

/** 放进“我的说法”的一句。 */
export const sinceSay = (/** @type {unknown} */ since) => (phrase(since) ? [`It has been this way ${sinceWords(phrase(since))}.`] : []);
/** 放进“请给我”的一条：哪天知道的，证据只有协会有。 */
export const sinceAsk = (/** @type {unknown} */ since) => (phrase(since) ? ['The date the association first knew about this, and a copy of any notice it sent about it before now.'] : []);

/** 该州有期限、是建起来的东西、而且确实过了期限，才写这一段。 */
export function tooLateLines(/** @type {{ state?: string, since?: unknown, about?: unknown, today?: string }} */ { state = '', since = '', about = '', today = fineToday() }) {
  const rule = LIMITS[state];
  const years = yearsSince(since, today);
  if (!rule || years === null || years < rule.years || !isBuilt(about)) return [];
  return ['', `${rule.law} If the association believes it could still go to court over this, please tell me why the time has not run out. If it could not, please close this matter in writing and leave what is there as it is. The current rules can apply when it next needs replacing.`];
}

/** 业主页面的一步：说清这个期限管什么、不管什么。 */
export function tooLateStep(/** @type {{ state?: string, since?: unknown, about?: unknown }} */ a) {
  return tooLateLines(a).length ? [{ title: 'It has been there for years', text: 'Your state limits how long an association can wait before it sues over something already built, and the letter cites that limit. Find what proves the date: a permit, a dated photo, an old listing or satellite image, or a neighbor\'s signed line. The limit is about a lawsuit over what is there now. It may not stop a fine, and it does not cover money you owe or anything you build or replace later. Do not ignore court papers: a judge applies the limit only if you raise it.' }] : [];
}

/** 董事会页面的一步：别拖过期限。 */
export function boardLimitStep(/** @type {{ state?: string, about?: unknown }} */ { state = '', about = '' }) {
  const rule = LIMITS[state];
  return rule && isBuilt(about) ? [{ title: 'Do not wait too long', text: `${rule.law} Find out when it was built and when the board first knew. If the time may have run out, it is fairer and cheaper to let it stay until it next needs replacing, and to put that in writing.` }] : [];
}
