/* 回邮件里认出他选了什么（2026-12-26）。只用代码，不调模型。宁可认不出也不猜：认不出就回他一句问清楚（owner-survey.mjs 规矩 6）。
只认这几种写法，而且整句只能是这个：编号（可带 I choose / option / 我选 / 第…个）、字母、选项原文、None of these / 都不选 / 0；
两个选项且一正一反时的 yes / no / 同意 / 不同意。下面另起一行的寒暄和署名可以有，但带问号、条件、别的数字或选项就算认不准。 */

const CUT = /^\s*>|^-{2,}\s*(Forwarded|Original|原始邮件|转发)|^-{5,}|^_{10,}|^\s*(From|发件人)\s*[:：]|^On .+wrote:\s*$|写道\s*[:：]\s*$/i;
const SIGNATURE = /^--\s*$|^(sent from |get outlook for|发自我的)/i;
const GREETING = /^(hi|hello|hey|dear)\b[^.?]{0,40}$|^(你好|您好)[，,！!。]?$/i;
const CLOSING = /^(thanks|thank you|thanks so much|thank you so much|many thanks|regards|best|best regards|kind regards|cheers|sincerely|谢谢|多谢)[\s,!.，。！]*$/i;
const UNSURE = /\d|[?？]|\b(but|if|only|unless|instead|actually|not|no|yes|except|however|or|both|change|maybe|depends|which|what)\b|但|如果|除非|不|还是|或|改|吗/i;

/** 他新写的那几行：引用的原信、签名、开头称呼和结尾客套都去掉。 */
export function freshLines(body) {
  const all = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  let cut = all.findIndex((l, i) => CUT.test(l) || SIGNATURE.test(l) || (/^On .+/i.test(l) && /wrote:\s*$/i.test(all[i + 1] || '')));
  const lines = (cut < 0 ? all : all.slice(0, cut)).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1 && GREETING.test(lines[0])) lines.shift();
  const bye = lines.findIndex((l, i) => i > 0 && CLOSING.test(l));
  if (bye > 0) lines.splice(bye);
  return lines;
}

const norm = (x) => String(x ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”"*]/g, '').replace(/\s+/g, ' ').replace(/^[\s.,!:;。！，：()（）[\]-]+|[\s.,!:;。！，：()（）[\]-]+$/g, '');
const bare = (line) => norm(line).replace(/[\s,，.]*(thanks|thank you|please|谢谢)$/, '').replace(/[\s.,!。！，]+$/, '');

const NONE_WORDS = /^(0|none|none of these|none of them|none of the above|都不选|都不要|以上都不|以上都不选)$/;
const LEAD = /^(?:(?:i(?:'d| would)? ?(?:choose|pick|want|prefer|vote(?: for)?|like)|my (?:answer|choice|vote) is|i'm for)\s*)?(?:(?:number|option|choice|no\.|#)\s*)?[:：]?\s*/;
const LEAD_ZH = /^我?(?:选择|选|投)?\s*第?\s*/;
const AFFIRM = /^(yes|approve|agree|for\b|in favor|in favour|support|同意|赞成|支持|是)/;
const DENY = /^(no\b|against|do not|don't|disagree|oppose|reject|不|反对)/;
const SPLIT = /\s*(?:,|，|、|&|\+|\band\b|和)\s*/;

const numberOf = (x) => (/^\d/.test(x) ? Number(x) : x.charCodeAt(0) - 96);
function pickOne(line, options) {
  const said = bare(line);
  if (!said) return null;
  if (NONE_WORDS.test(said)) return [0];
  const texts = options.map((o) => norm(o.text));
  const whole = texts.findIndex((x, i) => said === x || said === `${i + 1}. ${x}` || said === `${i + 1} ${x}`);
  if (whole >= 0) return [whole + 1];
  if (options.length === 2) {
    const yes = /^(yes|yes i agree|i agree|agree|同意|赞成|我同意)$/.test(said);
    const no = /^(no|no i disagree|i disagree|disagree|不同意|反对|我不同意)$/.test(said);
    if (yes || no) {
      const aff = texts.filter((x) => AFFIRM.test(x)), den = texts.filter((x) => DENY.test(x));
      return aff.length === 1 && den.length === 1 ? [texts.indexOf((yes ? aff : den)[0]) + 1] : null;
    }
  }
  // “2, because the old one leaks”：编号后面跟着理由（2026-12-26）。理由里有条件、别的数字、别的选项的不算；记下以后会回信告诉他，记错了再回一次就改。
  const why = /^(?:(?:option|number|choice)\s*)?(\d{1,2}|[a-h](?=\s*[,.:;—–-]))\s*(?:[,.:;—–-]|\bbecause\b|\bsince\b|因为|，|。)\s*(\D.*)$/.exec(said.replace(LEAD, ''));
  if (why && !UNSURE.test(why[2]) && !/^(?:and|和|[a-h]\b)/.test(why[2]) && !texts.some((x, i) => i + 1 !== numberOf(why[1]) && why[2].includes(x))) return [numberOf(why[1])];
  const rest = said.replace(LEAD, '').replace(LEAD_ZH, '').replace(/\s*(号|个|项)$/, '');
  const parts = rest.split(SPLIT).map((p) => p.replace(/^第?\s*|\s*(号|个|项)$|[.)]$/g, ''));
  if (parts.every((p) => /^\d{1,2}$/.test(p))) return parts.map(Number);
  if (parts.every((p) => /^[a-h]$/.test(p))) return parts.map((p) => p.charCodeAt(0) - 96);
  return null;
}

// 开头是“2.”“2)”“Option 2:”这样明写了编号的：后面说什么都记这个号，那些话交给董事（2026-12-26 测试征询里“2. Not until I see the budget…”没记上）。
// 不算的：后面还列着别的编号（一串问题或清单）、改口或二选一、点了别的选项原文、编号后面第一句就是问句。
const NUMBERED = /^(?:(?:option|number|choice)\s*|#\s*)?(\d{1,2})\s*(?:[.):]\s+|[。．）：]\s*)(\S.*)$/i;
const OTHER = /^(?:and|or|和|或)(?![a-z])|^\d{1,2}\s*(?:[.),、]|$)|\b(?:option|number|choice)\s*\d|#\s*\d|\bor \d{1,2}\b|\b(?:actually|make that)\b/i;
function numbered(first, more, options) {
  const m = NUMBERED.exec(first);
  if (!m) return null;
  const n = Number(m[1]), after = m[2], rest = [after, ...more].join(' ');
  if (n > options.length || OTHER.test(after) || OTHER.test(rest.slice(after.length).trim()) || more.some((l) => /^\d{1,2}\s*[.)、:]/.test(l))) return null;
  if (/^[^.!。！]*[?？]/.test(after) || options.some((o, i) => i + 1 !== n && norm(rest).includes(norm(o.text)))) return null;
  return { picked: [n], extra: true };
}

/** @returns {{ picked: number[], extra: boolean } | null} extra：除了选项还写了别的话。认不准就是 null。 */
export function readChoice(body, options, many = false) {
  const [first, ...more] = freshLines(body);
  if (first === undefined) return null;
  const got = pickOne(first, options);
  const rest = more.join(' ');
  if (!got || (rest && (UNSURE.test(rest) || options.some((o) => norm(rest).includes(norm(o.text)))))) return numbered(first, more, options);
  const picked = [...new Set(got)].sort((a, b) => a - b);
  if (picked.some((n) => n < 0 || n > options.length)) return null;
  if (picked.length > 1 && (!many || picked[0] === 0)) return null;
  return { picked, extra: Boolean(rest) };
}

/** 签名：回信里要有“我签”和他的全名，才算签了；只写 yes 没写名字的，回他一句要名字。写 NO 就是不签。
 *  @returns {{ picked: number[], extra: boolean, comment: string } | { need: 'name' } | null} */
export function readSign(body) {
  const lines = freshLines(body);
  if (!lines.length) return null;
  const said = bare(lines[0]);
  if (/^(0|no|i do not sign|i don't sign|i will not sign|i won't sign|不签|我不签)$/.test(said)) return { picked: [0], extra: lines.length > 1, comment: '' };
  const m = /^(?:yes[\s,.]+)?(?:i sign(?: this| it)?|i will sign(?: this| it)?|signed|sign|yes|1|我签|同意签|签)(?=$|[\s,.:;，。：-])[\s,.:;，。：-]*(.*)$/i.exec(lines[0].replace(/[“”"*]/g, '').trim());
  if (!m) return null;
  const name = nameIn(m[1]) || nameIn(lines[1] ?? '');
  return name ? { picked: [1], extra: false, comment: name } : m[1] || lines.length > 1 ? null : { need: 'name' };
}
/** 像个人名：两个词以上的字母，或两个字以上的中文；带问号、数字、条件的都不算。 */
const nameIn = (x) => {
  const n = String(x).replace(/^(my name is|name:|this is|姓名[:：]|我是)\s*/i, '').replace(/[.,，。\s]+$/, '').trim();
  return n.length <= 80 && !UNSURE.test(n) && (/^\p{L}[\p{L}.'’-]*(?:\s+\p{L}[\p{L}.'’-]*){1,4}$/u.test(n) || /^[\u4e00-\u9fff]{2,5}$/.test(n)) ? n : '';
};
/** 写一段话的：他新写的那几行就是回答。 */
export function readWords(body) {
  const said = freshLines(body).join('\n').trim();
  return said ? { picked: [1], extra: false, comment: said.slice(0, 2000) } : null;
}

/** 发起人对草稿的回话：send 发出、stop 撤掉；别的（带条件、要改）都是 null。 */
export function readGoAhead(body) {
  const [first, ...more] = freshLines(body);
  if (first === undefined || (more.length && UNSURE.test(more.join(' ')))) return null;
  const said = bare(first);
  if (/^(yes|y|send|send it|yes send it|yes, send it|是|是的|发出|发吧|发出去)$/.test(said)) return 'send';
  if (/^(stop|cancel|don't send|do not send|不发|不要发|撤掉)$/.test(said)) return 'stop';
  return null;
}
