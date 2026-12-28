// 替他盯日子（2026-12-26 连着走一遍时发现：信和电话都有人跟，递交以后没人跟）。
// 他在网页对话里说递了投诉、寄了挂号信、小额法庭立了案、哪天听证开庭、对方答应哪天答复：记下来，到日子写一句固定的话进发件表 fretgone.outbox，由送达层去说。
// 递投诉以外的几种，必须他自己说了日子（含今天、昨天、下周二这类算得出来的）才记；“下周”“上个月”这类说不准的不记。
// 不叫模型。借用 fretgone.funnel_event：flow='filing_watch'，step=web:<浏览器号>，ref 是 waiting / asked。
import { isChinese } from './talk-language.mjs';
import { stateOffice } from './state-office.mjs';

const FILED = /\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:filed|submitted|lodged|mailed in|sent in)\b[^.!?\n]{0,60}\b(?:complaints?|petition|affidavit|dispute form|request for (?:assistance|mediation|investigation))\b|\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*reported\b[^.!?\n]{0,80}\bto\b[^.!?\n]{0,30}\b(?:code enforcement|animal control|fire|building|health|county|city|town|township)\b/i;
const FILED_ZH = /(?:我|我们)(?:已经|刚刚?|今天|昨天|也)*(?:向|给|在|跟)?[^。！？\n]{0,20}(?:递|提交|递交|交)了?[^。！？\n]{0,12}(?:投诉|申诉|申请书)|(?:投诉|申诉)[^。！？\n]{0,6}(?:已经)?(?:递|提交|递交|交)(?:上去)?了/;
// 交给协会自己的不算：那有信和电话两条线跟着。
const OFFICIAL = /\b(?:state|division|department|attorney general|ombudsman|commission|agency|county|city|town|township|code enforcement|animal control|fire (?:department|marshal|prevention)|building department|health department|inspector|hud|real estate|cfpb|bbb)\b|州|政府|部门|检察长|监察|委员会|市里|县里|消防|城管|动物管理|建管|卫生局|HUD/i;
const NUMBER = /\b(?:confirmation|case|reference|complaint|file|tracking|ticket)\s*(?:number|no\.?|#|id)?\s*(?:is|was|:|#)?\s*#?\s*([A-Z0-9][A-Z0-9-]{3,24})\b|(?:编号|案号|回执号|确认号)[^A-Za-z0-9\n]{0,6}([A-Za-z0-9][A-Za-z0-9-]{3,24})/gi;
const plusDays = (ymd, n) => new Date(Date.parse(`${ymd}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** 他这句话是不是在说“递给官方了”；是就返回编号（没说就空着）。 */
export function filedIn(text) {
  const t = String(text ?? '');
  const sentence = t.split(/(?<=[.!?。！？])\s*|\n/).find((s) => FILED.test(s) || FILED_ZH.test(s));
  // 法院立案归下面的小额法庭那一种；很久以前递的不算。
  if (!sentence || /\b(?:if|when|once|before|should|until)\s+(?:i|we)\b/i.test(sentence) || /如果|要是|等我|该不该/.test(sentence) || /\bcourt\b|small claims|法庭|法院/i.test(sentence) || LONG_AGO.test(sentence)) return undefined;
  const number = [...t.matchAll(NUMBER)].map((m) => m[1] ?? m[2]).find((n) => /\d/.test(n)) ?? '';
  if (!(OFFICIAL.test(sentence) || (number && OFFICIAL.test(t)))) return undefined;
  return { number, sentence };
}

const LONG_AGO = /\b(?:last (?:year|month|spring|summer|fall|winter)|(?:years?|months?) ago|back in)\b|去年|前年|上个月|几个?月前|半年前|很久以前/i;
const gap = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5);
export const WAIT_DAYS = 30;
export const LETTER_DAYS = 14;
const BEFORE_DAYS = 3;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DATE = new RegExp([
  String.raw`\b(\d{4})-(\d{2})-(\d{2})\b`,
  String.raw`\b(${MONTH})\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(\d{4}))?`,
  String.raw`\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(${MONTH})(?![a-z])(?:,?\s+(\d{4}))?`,
  String.raw`(?<![\d/])(\d{1,2})/(\d{1,2})(?:/(\d{4}|\d{2}))?(?![\d/])`,
  String.raw`(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]`,
  String.raw`\b(today|tonight|this (?:morning|afternoon)|just now|yesterday|tomorrow)\b|(今天|刚才|刚刚|昨天|前天|明天|后天)`,
  String.raw`\b(\d{1,2}) days? ago\b|(\d{1,2})\s*天前`,
  String.raw`\bin (\d{1,2}) days?\b|(\d{1,2})\s*天后`,
  String.raw`\b(?:(last|this|next|on|by|before)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b`,
  String.raw`(上|下|这|本)?个?(?:周|星期|礼拜)([一二三四五六日天])`,
].join('|'), 'gi');

const ymd = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d, 12));
  return m >= 1 && m <= 12 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : undefined;
};

/** 一个日期匹配换成 yyyy-mm-dd。way：这件事该在过去（past）还是将来（future），没写年份、只说星期几时靠它定。 */
function dayOf(m, today, way) {
  const year = Number(today.slice(0, 4));
  const near = (y, mo, d) => {
    if (y) return ymd(y < 100 ? 2000 + y : y, mo, d);
    const here = ymd(year, mo, d);
    if (!here) return undefined;
    if (way === 'past') return here > today ? ymd(year - 1, mo, d) : here;
    return here < today ? ymd(year + 1, mo, d) : here;
  };
  const month = (word) => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1;
  if (m[1]) return ymd(+m[1], +m[2], +m[3]);
  if (m[4]) return near(+m[6] || 0, month(m[4]), +m[5]);
  if (m[7]) return near(+m[9] || 0, month(m[8]), +m[7]);
  if (m[10]) return near(+m[12] || 0, +m[10], +m[11]);
  if (m[14]) return near(+m[13] || 0, +m[14], +m[15]);
  const word = (m[16] ?? m[17])?.toLowerCase();
  if (word) return plusDays(today, /yesterday|昨天/.test(word) ? -1 : word === '前天' ? -2 : /tomorrow|明天/.test(word) ? 1 : word === '后天' ? 2 : 0);
  if (m[18] ?? m[19]) return plusDays(today, -Number(m[18] ?? m[19]));
  if (m[20] ?? m[21]) return plusDays(today, Number(m[20] ?? m[21]));
  const now = new Date(`${today}T12:00:00Z`).getUTCDay();
  if (m[23]) {
    const lead = m[22]?.toLowerCase(), want = WEEKDAYS.indexOf(m[23].toLowerCase());
    const back = lead === 'last' || (way === 'past' && lead !== 'next');
    const n = back ? -(((now - want + 7) % 7) || 7) : ((want - now + 7) % 7) || 7;
    return plusDays(today, n);
  }
  const want = '一二三四五六日'.indexOf(m[25] === '天' ? '日' : m[25]) + 1; // 周一=1 … 周日=7
  const monday = plusDays(today, -((now + 6) % 7));
  if (m[24] === '上') return plusDays(monday, want - 8);
  if (m[24] === '下') return plusDays(monday, want + 6);
  const here = plusDays(monday, want - 1);
  if (m[24]) return here;
  if (way === 'past') return here > today ? plusDays(here, -7) : here;
  return here < today ? plusDays(here, 7) : here;
}

/** 这件事说的是哪天：先看触发词后面的第一个日子，没有再看前面最近的。latest：改期时取最后说的那个。 */
function dateNear(sentence, at, today, way, latest = false) {
  // “about the Dec 20 meeting”“12月20日的通知”说的是那件事的日子，不是寄、交、开庭的日子。
  const found = [...sentence.matchAll(DATE)]
    .filter((m) => !/\b(?:about|regarding|dated|since)\s+(?:the\s+)?$/i.test(sentence.slice(0, m.index)) && !/^\s*(?:(?:board )?meeting|incident|notice|letter|leak|fine|violation|bill|storm)\b|^的/i.test(sentence.slice(m.index + m[0].length)))
    .map((m) => ({ at: m.index, day: dayOf(m, today, way) })).filter((x) => x.day);
  if (latest) return found.at(-1)?.day;
  return (found.find((x) => x.at >= at) ?? found.filter((x) => x.at < at).at(-1))?.day;
}

// 打算做、该不该做、没做成、问句式的假设：都不记。
const UNSURE = /\b(?:if|whether|should|would|could|might|maybe|going to|plan(?:ning)? to|want(?:s|ed)? to|about to|thinking|haven['’]?t|hasn['’]?t|didn['’]?t|don['’]?t|never|not yet|not sure|i think|probably|can i|do i)\b|如果|要是|假如|该不该|要不要|应该|打算|准备|想要?去|想[寄告起立]|还没|没有?[寄收立签开定回答]|可能|大概|也许|好像|不确定|等我/i;

// 对方的许诺本来就带 would（“they said they would…”），单独一套。
const NO_PROMISE = /\b(?:if|whether|should|never|not sure|i think|maybe|probably|haven['’]?t|hasn['’]?t|didn['’]?t|won['’]?t|refused)\b|如果|要是|假如|应该|没有?答应|不确定|可能|大概|也许|好像/i;
const MAIL_SIGNED = /\b(?:they|he|she|the (?:board|hoa|association|manager|management(?: company)?|landlord|neighbou?r|president|secretary|company))\b[^.!?]{0,20}\bsigned for\b[^.!?]{0,30}\b(?:my|our|the)\b[^.!?]{0,20}\b(?:certified|registered)\b|\b(?:my|our) (?:certified|registered)(?: mail)? (?:letter|notice)?[^.!?]{0,30}\b(?:was|got) (?:delivered|signed)|(?:对方|他们|协会|董事会|物业|房东|邻居|会长)[^。！？]{0,20}签收了?[^。！？]{0,10}挂号|(?:我|我们)的?挂号信[^。！？]{0,20}(?:被)?(?:签收|送达)了/i;
const MAIL_SENT = /\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:sent|mailed|posted)\b[^.!?]{0,80}\b(?:certified|registered)\b|\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:sent|mailed)\b[^.!?]{0,20}\b(?:certified|registered) (?:mail|letter)|(?<![给跟替让向对])(?:我|我们)(?![^。！？]{0,4}(?:邻居|朋友|房东))[^。！？]{0,20}(?:寄|发)(?:出去?|走)?了?[^。！？]{0,14}挂号|(?<![给跟替让向对])(?:我|我们)(?![^。！？]{0,4}(?:邻居|朋友|房东))[^。！？]{0,20}挂号信?[^。！？]{0,8}(?:寄|发)(?:出去?|走)?了/i;
const COURT = /\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:filed|opened|started)\b[^.!?]{0,60}\bsmall[- ]claims\b|\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:sued|took)\b[^.!?]{0,50}\bsmall[- ]claims\b|(?:我|我们)(?![^。！？]{0,4}(?:邻居|朋友))[^。！？]{0,30}小额(?:法庭|法院|索赔)[^。！？]{0,12}(?:立(?:了)?案|起诉了|递了|告了)/i;
const HEARING = /\b(?:(?:my|our)\s+(?:[a-z-]+\s+){0,2}(?:hearing|trial|court date)|(?:i|we)(?:['’]ve)?\s+(?:have|got|received)\s+(?:a|the)\s+(?:[a-z-]+\s+){0,2}(?:hearing|trial|court date)|(?:the|small claims)\s+(?:hearing|trial|court date)\s+(?:is|was|has been)\s+(?:set|scheduled|moved|rescheduled|on)\b)|(?:我的?|我们的?|我们?[^。！？，]{0,8})?(?:听证会?|开庭|庭审)(?:的?(?:时间|日子|日期))?[^。！？，]{0,6}(?:是|在|定|改|排)|(?:我|我们)[^。！？]{0,16}(?:要|得)?(?:开庭|听证)/i;
const OTHERS = /\b(?:his|her|their|(?:neighbou?r|friend|tenant|landlord|brother|sister|mom|dad)['’]s)\s+(?:[a-z-]+\s+){0,2}(?:hearing|trial|court date)|(?:邻居|朋友|房客|房东|他|她|别人)(?:的)?(?:听证|开庭|庭审)/i;
const PROMISE = /\b(?:they|he|she|the (?:board|hoa|association|manager|property manager|management(?: company)?|landlord|neighbou?r|president|insurance(?: company)?|insurer|adjuster|company|city|county))\b[^.!?]{0,30}\b(?:promised|agreed|said|told (?:me|us)|wrote)\b[^.!?]{0,60}\b(?:respond|reply|answer|get back|let (?:me|us) know|decide|decision|response|an update)\b[^.!?]{0,30}?\b(?=by|on|before|in \d|today|tomorrow|next|this|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:对方|他们|协会|董事会|物业|房东|邻居|会长|保险公司|理赔员)[^。！？]{0,16}(?:答应|承诺|说)[^。！？]{0,30}(?:答复|回复|回信|给[^。！？]{0,4}消息|给[^。！？]{0,4}结果|决定)/i;
const MOVED = /\b(?:moved|rescheduled|postponed|continued to|pushed back)\b|改到|改期|改成|推迟|延到/i;

const sentences = (text) => String(text ?? '').split(/(?<=[.!?。！？])(?!\d)\s*|\n/).filter(Boolean);
// “Dec. 23”里的点不算句号。
const flat = (text) => String(text ?? '').replace(/\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\./gi, '$1');

/** 要记的那一条“递了投诉”。today 是加州日期。state 是他说过的州（全名，大小写都行：states.ts 给的是小写），不知道就空着。 */
export function filingToWatch(text, { state: where = '', condo = false, today }) {
  const state = where.replace(/\b(?!of\b)[a-z]/g, (c) => c.toUpperCase());
  const filed = filedIn(text);
  if (!filed) return undefined;
  const said = dateNear(flat(filed.sentence), 0, today, 'past');
  if (said && (said > today || gap(said, today) > WAIT_DAYS)) return undefined;
  // 他说的是州里才写州里那个办公室的名字，别的（HUD、县里）不猜。
  const named = /\b(?:state|division|department|attorney general|ombudsman|real estate)\b|州/i.test(text) && state ? stateOffice(state)?.office ?? '' : '';
  const day = said ?? today;
  const ask = plusDays(day, WAIT_DAYS);
  return { number: filed.number, office: named, zh: isChinese(text), filed: day, ask: ask > today ? ask : plusDays(today, 1), ...(day !== today ? { dated: true } : {}), ...(state === 'Florida' && condo && named ? { rule: 'florida-condo' } : {}) };
}

/** 一条要盯的日子。没有 kind 的是“递了投诉”。
 * @typedef {{ kind?: string, key?: string, date?: string, ask: string, zh: boolean, number: string, moved?: boolean, office?: string, filed?: string, dated?: boolean, rule?: string }} Watch */

/** 这句话里要盯的全部日子。
 * @returns {Watch[]} */
export function datesToWatch(text, opts) {
  const { today } = opts;
  const zh = isChinese(String(text ?? ''));
  const state = filingToWatch(text, opts);
  /** @type {Watch[]} */
  const out = state ? [state] : [];
  const add = (kind, date, ask, extra = {}) => {
    if (!out.some((w) => w.key === `${kind}:${date}`)) out.push({ kind, date, ask, key: `${kind}:${date}`, zh, number: extra.number ?? '', ...extra });
  };
  const number = [...String(text ?? '').matchAll(NUMBER)].map((m) => m[1] ?? m[2]).find((n) => /\d/.test(n)) ?? '';
  // 过去发生的事（寄出、签收、立案）：日子不能在将来，也不能太久以前。
  const past = (sentence, hit, kind, wait) => {
    const day = dateNear(sentence, hit.index, today, 'past') ?? (/\bjust\b|刚刚?/i.test(hit[0]) ? today : undefined);
    if (!day || day > today || gap(day, today) > WAIT_DAYS) return;
    const ask = plusDays(day, wait);
    add(kind, day, ask > today ? ask : plusDays(today, 1), kind === 'court' ? { number } : {});
  };
  let signedFor = false;
  for (const sentence of sentences(flat(text))) {
    if (LONG_AGO.test(sentence)) continue;
    const promise = !NO_PROMISE.test(sentence) && PROMISE.exec(sentence);
    if (promise) {
      const day = dateNear(sentence, promise.index, today, 'future');
      if (day && day >= today && gap(today, day) <= 180) add('promise', day, plusDays(day, 1));
    }
    if (UNSURE.test(sentence)) continue;
    const signed = MAIL_SIGNED.exec(sentence);
    const sent = !signed && !signedFor && MAIL_SENT.exec(sentence);
    if (signed) {
      signedFor = true;
      // 签收了，按寄出那天记的那条就不要了。
      for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === 'mail_sent') out.splice(i, 1);
      past(sentence, signed, 'mail_signed', LETTER_DAYS);
    } else if (sent) past(sentence, sent, 'mail_sent', LETTER_DAYS);
    const court = COURT.exec(sentence);
    if (court) past(sentence, court, 'court', WAIT_DAYS);
    const hearing = !OTHERS.test(sentence) && HEARING.exec(sentence);
    if (hearing) {
      const moved = MOVED.test(sentence);
      const day = dateNear(sentence, hearing.index, today, 'future', moved);
      if (day && day >= today && gap(today, day) <= 270) {
        const early = plusDays(day, -BEFORE_DAYS);
        const before = early > today ? early : plusDays(today, 1);
        if (before < day) add('hearing_before', day, before, moved ? { moved } : {});
        add('hearing_after', day, plusDays(day, 1), moved ? { moved } : {});
      }
    }
  }
  return out;
}

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const en = (day) => `${EN_MONTHS[+day.slice(5, 7) - 1]} ${+day.slice(8, 10)}`;
const cn = (day) => `${+day.slice(5, 7)}月${+day.slice(8, 10)}日`;

const WORDS = {
  mail_sent: {
    en: (w) => `You told me you sent your certified letter on ${en(w.date)}. Has it been signed for, and have they answered? If there is no answer yet, tell me, and I will write a short follow-up that gives the date you mailed it.`,
    zh: (w) => `您告诉我，挂号信是${cn(w.date)}寄出的。对方签收了吗？回复您了吗？还没有回复的话告诉我，我来写一封催问的信，把寄出的日期写上。`,
  },
  mail_signed: {
    en: (w) => `You told me your certified letter was signed for on ${en(w.date)}. Have they answered? If not, tell me, and I will write a short follow-up that gives the date they received it.`,
    zh: (w) => `您告诉我，挂号信在${cn(w.date)}被签收了。对方回复您了吗？没有的话告诉我，我来写一封催问的信，把签收的日期写上。`,
  },
  court: {
    en: (w) => `You told me you filed your small claims case on ${en(w.date)}${w.number ? ` (number ${w.number})` : ''}. Has the other side been served, and has the court given you a hearing date? Tell me the date, and I will remind you before it.`,
    zh: (w) => `您告诉我，小额法庭的案子是${cn(w.date)}立的${w.number ? `（案号 ${w.number}）` : ''}。传票送到对方了吗？法院给开庭日期了吗？把日期告诉我，开庭前我提醒您。`,
  },
  hearing_before: {
    en: (w) => `You told me your hearing is on ${en(w.date)}. If you would like, tell me what it is about and what papers and photos you have, and I will help you put them and your main points in order.`,
    zh: (w) => `您告诉我，${cn(w.date)}要开听证会或开庭。愿意的话，告诉我是为了什么事、手上有哪些文件和照片，我帮您把材料和要点理清楚。`,
  },
  hearing_after: {
    en: (w) => `You told me your hearing was set for ${en(w.date)}. How did it go? Tell me what was decided or what happens next, and I will help with the next step. If it was moved, tell me the new date.`,
    zh: (w) => `您告诉我，听证或开庭定在${cn(w.date)}。结果怎么样？把决定或下一步告诉我，我接着帮您。如果改期了，告诉我新日期。`,
  },
  promise: {
    en: (w) => `You told me they promised you an answer by ${en(w.date)}. Did you get one? If not, tell me, and I will write a short follow-up that names that date.`,
    zh: (w) => `您告诉我，对方答应在${cn(w.date)}给您答复。收到了吗？没有的话告诉我，我来写一封催问的信，把这个日期写上。`,
  },
};

/** 到日子对他说的话。代码写死，不叫模型。佛州那句的依据是 state-offices.mjs（公寓投诉 30 天内要确认收到）。 */
export function filingWords(w) {
  if (w.kind) return WORDS[w.kind][w.zh ? 'zh' : 'en'](w);
  if (w.zh) return `您告诉我${w.dated ? `${cn(w.filed)}递了投诉` : `递了投诉，到现在 ${WAIT_DAYS} 天了`}${w.number ? `（编号 ${w.number}）` : ''}。${w.rule ? '佛州法律规定，这个部门要在 30 天内确认收到公寓的投诉。' : ''}他们回复您了吗？没有的话告诉我，我来写一封催问的信${w.number ? '，把编号写上' : ''}。`;
  return `${w.dated ? `You told me you filed your complaint on ${en(w.filed)}` : `It has been ${WAIT_DAYS} days since you told me you filed your complaint`}${w.office ? ` with the ${w.office.replace(/^the /i, '')}` : ''}${w.number ? ` (number ${w.number})` : ''}.${w.rule ? ' Florida law gives that office 30 days to acknowledge a condominium complaint.' : ''} Have you heard from them? If not, tell me, and I will write a short follow-up${w.number ? ' that quotes your number' : ''}.`;
}

/** 到了日子的，每条只说一次。这张表别的 flow 的 detail 不一定是 JSON，所以先认 flow 再解。 */
export async function filingWatchClock({ sql, today }) {
  const due = await sql`update fretgone.funnel_event set ref = 'asked' where flow = 'filing_watch' and ref = 'waiting' and case when flow = 'filing_watch' then detail::jsonb->>'ask' end <= ${today} returning id, step, detail`;
  for (const r of due) await sql`insert into fretgone.outbox (person_key, body, event) values (${r.step}, ${filingWords(JSON.parse(r.detail))}, ${`filing_watch:${r.id}`}) on conflict do nothing`;
  return due.length;
}
