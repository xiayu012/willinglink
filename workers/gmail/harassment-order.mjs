// 向法院申请禁止令用的事实陈述（2026-12-22，亲自读 300 个帖子：17gomwv 董事威胁撞死孩子、1f7fhk9 业主上门砸门骂走主席、1kttuij、r7vkio、1hiyucd、199wh16、1p3cnfb）。
// 以前遇到威胁只能给 HOA 写信，HOA 管不了人身安全。这里写的是法院表格里“发生了什么”那一栏能直接用的陈述，不是给对方的信。
// 只写用户说过的事，不加形容、不替他断言够不够格；宣誓和签名在法院自己的表格上。
import { formGuide } from './harassment-forms.mjs';
import { HARASSMENT_ORDERS } from './harassment-order-states.mjs';

export const orderFor = (state) => HARASSMENT_ORDERS[state] || null;
export const ASKS = {
  contact: 'Not contact me in any way, including through other people, by phone, message or social media.',
  away: 'Stay away from me and my home.',
  property: 'Not come onto my property or damage anything on it.',
  family: 'Not contact or come near the people who live with me.',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const para = (x) => { const s = String(x || '').trim(); return /[.!?]["'”]?$/.test(s) ? s : `${s}.`; };

/** “最近一次”那句已经写在经过里了：不再抄一遍。 @param {string} all @param {string} last */
const alreadyTold = (all, last) => {
  const words = (x) => String(x || '').toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const have = new Set(words(all));
  const w = words(last);
  return w.length > 3 && w.filter((x) => have.has(x)).length / w.length >= 0.8;
};

export function harassmentStatement({ state = '', other = '', relation = '', incidents = '', latest = '', fear = '', proof = '', witnesses = '', police = '', told = '', asks = [], name = '' }) {
  const o = orderFor(state);
  const who = t(other) || 'this person';
  // 官方表格每一栏抄哪一段，单独一页放在陈述后面（2026-12-23）；加州的表由我们直接填好，不需要。
  const guide = formGuide(state, { other, relation, latest, fear, proof, witnesses, police, told, name });
  const want = (asks.length ? asks : ['contact', 'away']).filter((k) => ASKS[k]).map((k) => ASKS[k]);
  return [
    `Statement of facts for ${o ? o.order : 'a court order to stop threats or harassment'}`,
    ...(name ? [`Person asking for the order: ${t(name)}`] : []),
    `Person the order is against: ${t(other) || 'I do not know the name.'}`,
    '',
    ...(relation ? [`Who this person is to me: ${para(relation)}`, ''] : []),
    // 还没讲经过时不印一个空标题。
    ...(incidents.trim() ? ['What happened:', para(incidents)] : []),
    ...(latest && !alreadyTold(incidents, latest) ? ['', `The most recent time: ${para(latest)}`] : []),
    ...(fear ? ['', `How this has affected me: ${para(fear)}`] : []),
    ...(told ? ['', `What I did to make it stop: ${para(told)}`] : []),
    ...(police ? ['', `Police: ${para(police)}`] : []),
    ...(witnesses ? ['', `People who saw or heard it: ${para(witnesses)}`] : []),
    ...(proof ? ['', `What I can show the court: ${para(proof)}`] : []),
    '',
    `I ask the court to order ${who} to:`,
    ...want.map((x, i) => `${i + 1}. ${x}`),
    ...(guide.length ? ['', '', ...guide] : []),
  ].join('\n');
}

// 对方是前任、伴侣时走的是另一种命令（家暴 / 约会暴力保护令），不是邻居之间这一种（2026-12-23，读帖 y24loy：
// 女儿被前男友打伤，线上 AI 推了邻居用的禁止令）。加州法院自助页写明家暴禁止令的对象含交往过的人（selfhelp.courts.ca.gov/DV-restraining-order）；
// 别州没逐条读，所以页面只说“通常是另一种命令，问法院书记员”。热线号码见 thehotline.org。
const EX = /\bex[- ]?(boyfriend|girlfriend|husband|wife|partner|fianc)|\bmy ex\b(?![- ](neighbor|president|director|board|boss|tenant|roommate|landlord|manager|friend|business))/i;
const PARTNER = /^\s*(my |her |his |our )?((daughter|son)(['’]s)? )?(boyfriend|girlfriend|husband|wife|spouse|fianc|ex\b(?!-))/i;
export const partnerCase = (relation = '', incidents = '') => EX.test(`${relation} ${incidents}`) || PARTNER.test(relation);
export const PARTNER_NOTE = 'Someone you dated, married or lived with is usually handled by a different order, a domestic violence or dating violence protective order, not the one for neighbors. Ask the court clerk for that one before you file. The National Domestic Violence Hotline, 800-799-7233, helps with it for free.';
