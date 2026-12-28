// 把各州的禁止令申请表直接填好（2026-12-23，2026-12-22 jimmy：“尽量包办一切”）。填表在用户自己的浏览器里做（app/court-forms.tsx），内容不经过我们的服务器。
// 只填用户说过的事。写不下就写“见附上的陈述”，并把陈述（不带给用户看的对照页）放进 attach，页面给一个打印按钮。签名、日期、案号、地址、要宣誓的“是不是”都留给他。
import { HARASSMENT_PDF } from './harassment-pdf-fields.mjs';
import { formFor } from './harassment-forms.mjs';
import { ASKS, harassmentStatement } from './harassment-order.mjs';

// 西弗吉尼亚的表把弯引号印成 “fi”“fl”，所以一律换成直的（2026-12-23 渲染出来看到的）。
const t = (x) => String(x || '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').trim();
const name = (x) => t(x).replace(/[.\s]+$/, '');
const para = (x) => { const s = t(x); return !s || /[.!?]["'”]?$/.test(s) ? s : `${s}.`; };

/** 名、中间名、姓。只有一个词就只填名；Jr.、III 跟着姓走。 */
export function nameParts(x) {
  // 还不知道的名字占位的记号（brain/hands/fact-names.ts）：名和姓两格都算空着。
  if (/^\[~\w+~\]$/.test(name(x))) return { first: name(x), middle: '', last: name(x) };
  const w = name(x).split(/\s+/).filter(Boolean);
  const suffix = w.length > 2 && /^(jr|sr|ii|iii|iv)\.?$/i.test(w[w.length - 1]) ? ` ${w.pop()}` : '';
  if (w.length < 2) return { first: w[0] || '', middle: '', last: '' };
  return { first: w[0], middle: w.slice(1, -1).join(' '), last: `${w[w.length - 1]}${suffix}` };
}

/** 一段字按顺序写进一串格子；boxes：[格子名, 每行几个字, 几行]。写不下返回 null。 */
export function flow(text, boxes) {
  const rows = boxes.flatMap(([field, chars, n = 1]) => Array.from({ length: n }, () => ({ field, chars })));
  const out = {};
  let i = 0;
  for (const line of t(text).split('\n').map(t).filter(Boolean)) {
    let cur = '';
    const end = () => {
      if (i >= rows.length) return false;
      out[rows[i].field] = out[rows[i].field] ? `${out[rows[i].field]}\n${cur}` : cur;
      i += 1;
      cur = '';
      return true;
    };
    for (const w of line.split(/\s+/)) {
      while (cur ? cur.length + 1 + w.length > (rows[i]?.chars ?? 0) : w.length > (rows[i]?.chars ?? Infinity)) if (!end()) return null;
      cur = cur ? `${cur} ${w}` : w;
    }
    if (!end()) return null;
  }
  return out;
}

// “其他”那几行往往很窄，全句放不下就用短的。
const SHORT = { contact: 'no contact in any way', away: 'stay away from me and my home', property: 'stay off my property and not damage it', family: 'stay away from the people who live with me' };
const SEE = 'See the attached statement.';

/** @returns {Array<{file:string,name:string,title:string,values:Record<string,string|boolean>,todo:string,attach?:string}>} */
export function harassmentPdf(state, d = {}) {
  const forms = HARASSMENT_PDF[state];
  if (!forms) return [];
  const latest = para(d.latest);
  const fear = d.fear ? `How this has affected me: ${para(d.fear)}` : '';
  const told = d.told ? `What I did to make it stop: ${para(d.told)}` : '';
  const incidents = para(d.incidents);
  const join = (...x) => x.filter(Boolean).join('\n');
  const SAY = {
    all: join(incidents, latest && `The most recent time: ${latest}`, fear, told),
    recent: latest || incidents,
    recentFear: join(latest || incidents, fear, told),
    first: incidents,
    latest,
    past: latest ? incidents : '',
    pastFear: join(latest ? incidents : '', fear, told),
    fear: para(d.fear),
    told: para(d.told),
  };
  const asks = (d.asks?.length ? d.asks : ['contact', 'away']).filter((k) => ASKS[k]);
  return forms.map((f) => {
    const v = {};
    let attached = false;
    const put = (fields, x) => { if (t(x)) for (const k of fields || []) v[k] = t(x); };
    const tick = (fields) => { for (const k of fields || []) v[k] = true; };
    // 写不下：先试“最近一次”加“全文见附件”，再不行只写见附件。
    const write = (boxes, text, short = '') => {
      if (!t(text)) return;
      const whole = flow(text, boxes);
      attached ||= !whole;
      Object.assign(v, whole || (short && flow(`${short} The full account is in the attached statement.`, boxes)) || flow(SEE, boxes));
    };
    for (const [who, x] of [['me', d.name], ['other', d.other]]) {
      const p = nameParts(x);
      put(f[who], name(x));
      put(f[`${who}F`], p.first);
      put(f[`${who}M`], p.middle);
      put(f[`${who}L`], p.last);
      put(f[`${who}LFM`], p.last ? `${p.last}, ${p.first}${p.middle ? ` ${p.middle}` : ''}` : p.first);
    }
    tick(f.type);
    if (f.relation && t(d.relation)) { write(f.relation, name(d.relation)); tick(f.relationBox); }
    for (const [boxes, what] of f.say || []) write(boxes, SAY[what], /^(all|recent)/.test(what) ? latest : '');
    if (t(d.told)) tick(f.toldBox);
    // 有对应的格就打勾；没有的写进“其他”那几行；连“其他”都没有就请他自己写上。
    const own = asks.filter((k) => f.asks[k]?.length);
    own.forEach((k) => tick(f.asks[k]));
    if (asks.includes('away')) put(f.awayName, name(d.name));
    if (own.length) tick(f.asksBox);
    if (asks.length) tick(f.askAny);
    const rest = asks.filter((k) => !f.asks[k]?.length);
    if (f.rest && rest.length) { const full = rest.map((k) => ASKS[k]).join(' '); write(f.rest, flow(full, f.rest) ? full : rest.map((k) => SHORT[k]).join('; ')); tick(f.restBox); }
    if (attached) tick(f.more);
    const todo = [
      attached && 'Some of it is longer than the space on the form, so print your statement with the button below and attach it.',
      f.todo,
      !f.rest && rest.length && f.say && !f.preprinted && `The form has no box for this, so ask the clerk where to write it: ${rest.map((k) => SHORT[k]).join('; ')}.`,
      f.say?.some(([, what]) => what.startsWith('past')) && !latest && incidents && 'We put everything that happened in the box for the most recent time. If there were earlier times, move them to the box for those.',
      formFor(state)?.sign,
    ].filter(Boolean).join(' ');
    return { file: `harassment/${f.file}`, name: `${f.title.replace(/[^\w .-]+/g, ' ').replace(/\s+/g, ' ').trim()}.pdf`, title: f.title, values: v, todo, ...(attached ? { attach: harassmentStatement({ ...d, state }).split('FOR YOU, NOT FOR THE COURT')[0].trim() } : {}) };
  });
}
