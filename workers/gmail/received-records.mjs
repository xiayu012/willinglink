/* 收回来的材料，我们先替用户读一遍（2026-12-23）。
jimmy：“我们搞出比较通用的能力……索取到了东西，然后我们的能力就是也进行一个阅读的动作。倒也不需要多么专业，就初步阅读嘛……把自己自认为阅读的不到位的地方，就继续告诉这个用户。”
原来只有一种情况会读：没带编号、又明说要财务记录的邮件线。可网站写出的信都带编号（[FG-ES-…] 等），带编号的回信走各自的流程就结束了，附件从来没人看。
现在所有索取类的信共用这一套：认出是哪次索取 → 每个附件读一遍 → 对照当初要的逐项说到了没有 → 指出值得看的地方（原文和页码）→ 说清哪里没读到 → 写好只要缺的那几样的下一封。
判断全部是代码；只有两处用模型，提示词都是原来就在用的：扫描页抄成文字（read-files.mjs）、账目核对（financial-records.mjs）。
jimmy 2026-12-23 定（“都按建议”）：结果只发给提出索取的本人（reportTo）；用邮件发，不用登录；扫描件和照片换能看图的模型，每封信最多 5 个文件、40 页（READING）；催件信由本人自己发，我们不代发（chaseLetter 只写不寄）。
注释不用 // 开头：// 会收给网站 AI 读。 */
import { human } from './dates.mjs';
import { everyHomeUrl } from './every-home-link.mjs';
import { collectAttachmentParts, parseAddressList, parseMailboxAddress } from './mail-parts.mjs';
import { ownersVote } from './records-request.mjs';
import { mailtoHref } from './sent-letter.mjs';

export const READING = {
  maxFiles: 5,
  /** 一封信里最多看几页扫描件或照片（要花模型的钱）；有文字的页不算在内。 */
  maxScannedPages: 40,
  maxTextPages: 200,
  maxChars: 120_000,
  maxBytes: 25 * 1024 * 1024,
  /** 账目核对：每次给模型两万字，一份文件最多几次。 */
  checkChars: 20_000,
  maxChecks: 6,
};
const reportTo = (c) => c.owner_email;

/* ---------------- 要了什么 ---------------- */

/* ask：信里怎么要；doc：真拿到的文件上怎么写。label 用在“没看到……”里。 */
export const TYPES = [
  ['budget', 'the budget', /\bbudgets?\b/i, /\bbudgets?\b/i],
  ['financials', 'financial statements', /financial (?:statements?|reports?|records?)|income statement|balance sheet/i, /balance sheet|income statement|profit (?:and|&) loss|statements? of (?:revenues?|income|operations|activities|cash flows?|financial)|financial (?:statements?|report)|(?:auditor|accountant)s?['’]?s? (?:report|compilation)/i],
  ['bank', 'bank statements', /bank (?:account )?(?:statements?|reconciliations?|records?)/i, /bank (?:statement|reconciliation)s?|statement (?:period|ending|date)|(?:beginning|opening|previous) balance/i],
  ['ledger', 'the ledger or list of payments', /\bledger\b|check register|transaction (?:records?|detail)|disbursements?/i, /\bledgers?\b|check register|transaction (?:list|detail|report)|disbursements?|accounts payable/i],
  ['invoices', 'invoices', /\binvoices?\b|\breceipts\b|\bbills?\b/i, /\binvoices?\b|\breceipts?\b|bill to\b|remit(?:tance)? to\b/i],
  ['minutes', 'meeting minutes', /\bminutes\b/i, /\bminutes\b|call(?:ed)? to order/i],
  ['declaration', 'the declaration (CC&Rs)', /\bdeclaration\b|cc&rs?\b|\bcovenants\b|^(?:the )?governing documents/i, /declaration of (?!insurance)|covenants,? conditions|\bcc&?rs?\b/i],
  ['bylaws', 'the bylaws', /\bby-?laws\b/i, /\bby-?laws\b/i],
  ['rules', 'the rules', /\brules?\b/i, /\brules\b|\bpolicy resolution\b|architectural (?:guidelines|standards)/i],
  ['payments', 'the payment schedule or lien waivers', /payment schedule|lien waivers?/i, /lien (?:waiver|release)|waiver (?:and|of) (?:release|lien)|(?:payment|draw) schedule|application for payment/i],
  ['contract', 'the contract', /\bcontracts?\b|\bagreements?\b/i, /\bagreements?\b|\bcontracts?\b|scope of (?:work|services)/i],
  ['bids', 'the bids or estimates', /\bbids?\b|\bproposals?\b|\bestimates?\b/i, /\bbids?\b|\bproposals?\b|\bestimates?\b|\bquot(?:e|ation)s?\b/i],
  ['license', "the contractor's license", /\blicen[cs]es?\b/i, /licen[cs]e (?:no|number|#|status|type|detail|classification)|contractor['’]?s? licen[cs]e/i],
  ['insurance', 'proof of insurance', /\binsurance\b|\bdeclarations page\b/i, /certificate of (?:liability )?insurance|\bacord\b|policy (?:number|period)|insurance polic(?:y|ies)|declarations? page/i],
  ['reserve', 'the reserve study', /reserve (?:study|funding plan|studies)/i, /reserve (?:study|fund(?:ing)? (?:plan|analysis)|analysis|component)/i],
  ['engineer', "the engineer's report", /\bengineer|\barchitect['’]?s/i, /\bengineer(?:s|ing)?\b|structural (?:report|assessment|evaluation)|\barchitects?\b/i],
  ['watchlogs', 'the fire watch logs', /fire watch logs?/i, /fire watch (?:log|schedule|record)/i],
  ['orders', 'orders and notices of violation', /notices? of violation|\bcitations?\b|closure order|\bevery order\b/i, /notice of violation|\bcitation\b|order to (?:comply|correct|vacate|abate|repair)|correction (?:notice|order)|fire watch (?:order|notice|required)/i],
  ['inspection', 'inspection reports', /\b(?:re)?inspection (?:and reinspection )?reports?|\binspection\b/i, /\b(?:re)?inspection\b|test (?:report|results)/i],
  ['appeal', 'how to appeal', /for appealing|how to appeal/i, /\bappeals?\b/i],
  ['permits', 'permits and approvals', /\bpermits?\b/i, /\bpermits?\b|certificate of (?:occupancy|completion)|plan review/i],
  ['lawsuit', 'court papers', /\blawsuits?\b|\bjudgments?\b/i, /\bplaintiffs?\b|\bdefendants?\b|case (?:no|number)\b|\bjudgment\b|settlement agreement/i],
  ['complaints', 'complaints', /every complaint|\bcomplaints? or service/i, /\bcomplaints?\b|service requests?/i],
  ['letters', 'emails and letters', /^(?:every |all )?emails?\b|\bcorrespondence\b/i, /^(?:from|sent|to|subject): /im],
  ['roster', 'the list of owners', /\b(?:list|roster|directory) of (?:the |all )?(?:owners|homeowners|members)\b|\b(?:owner|homeowner|member)s?['’]? (?:list|roster|directory)\b/i, /\b(?:owner|homeowner|member|resident|unit)s?['’]? (?:contact )?(?:list|roster|directory)\b|\b(?:list|roster|directory) of (?:the |all )?(?:owners|homeowners|members)\b/i],
  ['warranty', 'the warranty', /\bwarrant(?:y|ies)\b/i, /\bwarrant(?:y|ies)\b/i],
].map(([id, label, ask, doc]) => ({ id, label, ask, doc }));
const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));
/** 这几类交给账目核对看。 */
export const MONEY = new Set(['budget', 'financials', 'bank', 'ledger', 'invoices', 'reserve']);

const squash = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const clip = (x, n) => { const s = squash(x); return s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`; };

/* “怎么算的”“是否允许”“哪天开会”是问话，回一句话就行，不是一份文件；提到了规则、合同也不算要那份文件。 */
const QUESTION = /^(?:how|whether|what|who|when|where|why|which|can|would|if|confirmation|not|no|i|put|to|name|reverse|date|dates|day|names?|reasons?|provisions?|sections?|parts?|authority|schedule|result|procedure|written notice)\b/i;
const LEAD = /^(?:(?:and|or|please|send me|send|a copy of|copies of|copy of|a|an|the|every|any|each|all|your|our|its|full|exact|current|latest|most recent|recent|recorded|signed|written|for any charge or payment in question:)\s+|the association's\s+)+/i;
/** 这一项点名要了哪几类文件。“展示了……的发票”里 showing 后面的是说明，不是另一样要的东西。 */
export function typesAsked(item) {
  const found = [];
  const text = squash(item).replace(/^(?:for|about) each lawsuit[^:]*:/i, 'lawsuits,');
  const lead = text.replace(/^send me,[^,]*,/i, '').replace(LEAD, '');
  if (QUESTION.test(lead) && !/\ba copy of (?:it|them)\b/i.test(text)) return found;
  if (TYPE.appeal.ask.test(text)) return ['appeal'];
  for (const [i, part] of text.split(/[,;]\s*/).entries()) {
    if (i && /^(?:and )?(?:showing|including|with|where|which|so that|how|when)\b/i.test(part)) break;
    const [head, rest] = part.split(/\b(?:showing|including|that|which|where|who|covering|behind|supporting|about|connected to|between)\b/i);
    /* “fire watch, evacuation or closure order” 是命令，不是巡查记录。 */
    for (const t of TYPES) if (t.ask.test(head) && !found.includes(t.id)) found.push(t.id);
    if (rest !== undefined) break;
  }
  return found;
}

/* “请：1. 寄电子版 2. 扣下的列出来”是怎么给，不是要什么。 */
const HOW_TO = /^(?:please\s+)?(?:send electronic|forward copies|if (?:you|there|any)|keep any|tell me|confirm|reply|let me|stop|do not|give me a date)\b/i;
const ASKING = /\b(?:send|provide|share|forward|request|give me|show me|see|inspect|copy of|copies of|look at)\b/i;

const WANTED = /\b(?:send|provide|share|forward|requesting|request|give|show|see|inspect|copy of|copies of|look at)\s+(?:me\s+|us\s+|you\s+)?(?:for\s+|with\s+|a copy of\s+|copies of\s+)?(.+)/i;

/** 信里要的东西，一样一条。有清单按清单；没有清单就取“请给我……”那几句里点了文件名的。 */
export function askedItems(letter) {
  const lines = String(letter || '').replace(/\r\n?/g, '\n').split('\n').filter((l) => !/^\s*>/.test(l)).map((l) => l.trim());
  const list = [];
  let open = false;
  for (const l of lines) {
    const m = l.match(/^(?:\d{1,2}[.)]|[-*•–])\s+(.+)/);
    if (m) { list.push(m[1]); open = true; }
    else if (!l) open = false;
    else if (open) list[list.length - 1] += ` ${l}`;
  }
  let items = list.map(squash).filter((x) => x && !HOW_TO.test(x));
  if (!items.some((x) => typesAsked(x).length)) {
    items = squash(lines.join(' ')).split(/(?<=[.?!])\s+/).map((s) => s.match(WANTED)?.[1]).filter((x) => x && typesAsked(x).length).slice(0, 5);
  }
  return [...new Set(items)].slice(0, 20).map((text) => ({ text: clip(text, 400), types: typesAsked(text) }));
}
/* 催物业那封信里只有一两句随口的话（2026-12-23 用网站真写出来的信演了一遍才发现）：“I need a copy of the bylaws”“Where is the budget?”原来都认不出，
   “按合同把漏水修了”反倒当成要合同。先找“要什么”那个动作，再看它后面点了哪类文件；没有动作的，整句就是文件名才算。 */
const GET = /\b(send|provide|share|forward|email|request(?:ing|ed)?|ask(?:ing|ed)? (?:\w+ )?for|wait(?:ing|ed)? (?:for|on)|give|show|see|inspect|review|cop(?:y|ies) of|look at|need|want|get|where(?:'s| is| are))\s+(?:(?:to (?:see|get|have|inspect|review|look at)|me|us|you|your office|for|with)\s+)*(.+)/i;
const DOING = /^(?:fix|repair|replace|clean|remove|stop|follow|enforce|cancel|change|explain|tell|call|do|honor|finish|hold|let|answer|confirm|schedule|install|paint|approve)\b/i;
export function typesInAsk(said) {
  const found = [];
  for (const line of squash(said).replace(/\u2019/g, "'").split(/(?<=[.?!;])\s+/)) {
    let rest = line;
    let asked = false;
    for (let m = rest.match(GET); m; m = rest.match(GET)) {
      asked = true;
      rest = m[2];
      /* “需要有人把……修好”要的是修，不是文件。 */
      if (/^(?:need|want|get)$/i.test(m[1]) && /\b(?:fixed|repaired|replaced|cleaned|removed|done|finished)\b/i.test(rest)) continue;
      found.push(...typesAsked(rest));
    }
    if (!asked && !DOING.test(line.replace(LEAD, ''))) found.push(...typesAsked(line));
  }
  return [...new Set(found)];
}

/** 这封信是不是在要文件：至少点名一类文件，而且有“给我”的意思。 */
export const asksForRecords = (letter) => ASKING.test(String(letter || '')) && askedItems(letter).some((i) => i.types.length);

/* ---------------- 读到的字里有什么 ---------------- */

/** 一段字在哪：表格的行号写在行首；有页码的说第几页。 */
const whereOf = (page, line = '') => line.match(/^\[((?:Sheet: [^\]]+? )?Row \d+)\]/)?.[1] || (page.page ? `page ${page.page}` : '');
const plain = (line) => line.replace(/^\[(?:Sheet: [^\]]*|Row \d+)\]\s*/, '');
const nameWords = (filename) => String(filename || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_\-.+]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

/* 成句的话里提到“合同”“报告”不等于这就是那份文件；开头就点名的（“This Agreement is made…”“Minutes of the…”）才算。 */
const INTRO = /^\W*(?:this (?:is (?:an?|the) )?|(?:the |a )?(?:\w+ )?meeting (?:was |of [^.]{0,60} was )?)?$/i;
function names(line, doc) {
  const text = plain(line);
  const at = text.search(doc);
  if (at < 0) return false;
  const words = text.match(/[A-Za-z][\w'’-]*/g) || [];
  const sentence = words.length >= 6 && words.filter((w) => /^[a-z]/.test(w)).length > words.length / 2;
  return !sentence || INTRO.test(text.slice(0, at));
}
/** 是哪几类文件：只看文件名和每页开头。正文里顺口提到“预算”的会议纪要不算预算。 */
export function typesFound(filename, pages) {
  const found = [];
  const name = nameWords(filename);
  const add = (id, more) => { if (!found.some((f) => f.type === id)) found.push({ type: id, ...more }); };
  for (const [i, page] of pages.entries()) {
    const top = page.text.slice(0, i ? 200 : 600);
    /* 随附的说明信会把所有文件名都念一遍，不能当成都到了。 */
    if (/^\s*dear\b|\b(?:attached|enclosed) (?:please find|are|is|you will find)\b/im.test(page.text.slice(0, 1200))) {
      if (TYPE.letters.doc.test(top)) add('letters', { quote: clip(plain(top.split('\n').find((l) => TYPE.letters.doc.test(l)) || ''), 90), where: whereOf(page) });
      continue;
    }
    for (const t of TYPES) {
      const line = top.split('\n').find((l) => names(l, t.doc));
      if (line) {
        const at = plain(line).search(t.doc);
        add(t.id, { quote: clip(plain(line).slice(Math.max(0, at - 40)), 90), where: whereOf(page, line) });
      }
    }
  }
  for (const t of TYPES) if (t.id !== 'letters' && t.doc.test(name)) add(t.id, { byName: true });
  return found;
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATE = /\b(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d\d)|(\d{1,2})[/-](\d{1,2})[/-]((?:20)?\d\d))\b/gi;
/** 一行里的日期，都化成 YYYY-MM-DD。 */
export function datesIn(line) {
  return [...String(line).matchAll(DATE)].map((m) => {
    const month = m[1] ? MONTHS.findIndex((x) => x.startsWith(m[1].toLowerCase())) + 1 : Number(m[4]);
    const day = Number(m[2] || m[5]);
    const year = Number(m[3] || (m[6].length === 2 ? `20${m[6]}` : m[6]));
    return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;
  }).filter(Boolean);
}
/** 银行对账单覆盖了哪几个月：只认“对账单日期 / 期间 / 截至”那几行，取最后一个日期。 */
export function bankMonths(pages) {
  const months = new Set();
  for (const p of pages) for (const l of p.text.split('\n')) {
    if (!/statement|period|ending|through|as of/i.test(l)) continue;
    const last = datesIn(l).pop();
    if (last) months.add(last.slice(0, 7));
  }
  return [...months].sort();
}

const POINTERS = [
  ['deadline', 'A time limit. Check whether it is already running.', (s) => /\b(?:within|no later than|on or before|not later than|deadline)\b/i.test(s) && /\b(?:\d+|ten|fifteen|twenty|thirty|sixty|ninety)\)?\s*(?:calendar |business |working )?(?:days?|hours?)\b|\b20\d\d\b/i.test(s) && /\b(?:appeal|comply|compliance|correct|cure|pay|paid|respond|response|request a hearing|hearing|object|dispute|repair)/i.test(s)],
  ['expired', 'This date has passed.', (s, today) => /\bexp(?:ires?|iration|iry|\.)\b|\bvalid (?:through|until)\b/i.test(s) && datesIn(s).length > 0 && datesIn(s).every((d) => d < today)],
  ['withheld', 'Something was held back or blacked out.', (s) => /\bredacted\b|\bwithheld\b|\bprivileged\b/i.test(s)],
  ['draft', 'Not a final version.', (s) => /\bunaudited\b|\bnot (?:yet )?approved\b|^\W*draft\b|\bdraft (?:copy|only|minutes|budget|report)\b|\bpreliminary\b/i.test(s)],
  ['vote', 'A decision about money or a contract.', (s) => /\b(?:motion|moved|approved?|voted|resolved|ratified)\b/i.test(s) && /\b(?:special assessment|assessments?|contract|loan|borrow|increase|reserves?|legal fees|settlement)\b/i.test(s) && /\$\s?\d|\d+\s?%|\bspecial assessment\b|\bloan\b/i.test(s)],
  ['due', 'An amount to pay.', (s) => /\b(?:amount due|balance due|total due|past due|total (?:amount )?owed|please pay)\b/i.test(s) && /\$?\s?\d[\d,]*\.\d\d\b|\$\s?\d/.test(s)],
];
/** 值得先看的地方：只摘原文，说明是固定的话，不替他下结论。每份文件最多四处，一类最多两处。 */
export function pointers(pages, today) {
  const all = [];
  for (const page of pages) {
    /* 表格一行一句；正文先把折行接起来再断句。 */
    const lines = /^\[(?:Sheet|Row)/.test(page.text) ? page.text.split('\n') : page.text.split(/\n\s*\n|(?<=[.;:])\n|\n(?=[A-Z0-9•-])/).flatMap((b) => squash(b).split(/(?<=[.;])\s+(?=[A-Z(])/));
    for (const l of lines) {
      const s = squash(plain(l));
      if (s.length < 8 || s.length > 600) continue;
      const hit = POINTERS.find(([, , test]) => test(s, today));
      if (hit) all.push({ kind: hit[0], quote: clip(s, 220), where: whereOf(page, l), scan: page.how === 'scan' });
    }
  }
  const out = [];
  for (const [kind] of POINTERS) out.push(...all.filter((x) => x.kind === kind).filter((x, i, a) => a.findIndex((y) => y.quote === x.quote) === i).slice(0, 2));
  return out.slice(0, 4);
}

/** 给模型看的几段字：每段不超过两万字，带页码。 */
export function checkWindows(pages) {
  const out = [];
  let now = '';
  const push = () => { if (now.trim()) out.push(now); now = ''; };
  for (const p of pages) {
    const pieces = (p.page ? `[Page ${p.page}] ${p.text}` : p.text).split('\n');
    for (const l of pieces) {
      if (now.length + l.length + 1 > READING.checkChars) { push(); if (p.page && !l.startsWith('[Page')) now = `[Page ${p.page}] `; }
      now += `${l.slice(0, READING.checkChars - 20)}\n`;
    }
  }
  push();
  return { windows: out.slice(0, READING.maxChecks), cut: out.length > READING.maxChecks };
}

/** 一份读好的文件，整理成要存的几项。不存全文，只存摘出来的短句（原件一直在邮箱里）。 */
export async function digest({ filename, doc, today, check }) {
  const found = typesFound(filename, doc.pages);
  const money = found.some((f) => MONEY.has(f.type));
  const reading = {
    total: doc.total, unread: doc.unread, blank: doc.blank,
    scanned: doc.pages.filter((p) => p.how === 'scan').map((p) => p.page),
    unclear: doc.pages.filter((p) => p.unclear).map((p) => p.page),
    cut: doc.pages.some((p) => p.cut),
    found, months: found.some((f) => f.type === 'bank') ? bankMonths(doc.pages) : [],
    money, notes: pointers(doc.pages, today), findings: [], checkFailed: false,
  };
  if (check) {
    const { windows, cut } = checkWindows(doc.pages);
    let failed = 0;
    for (const text of windows) {
      const got = await check({ text, filename, money }).catch((e) => { console.error('records check failed:', e.message); failed++; return null; });
      reading.findings.push(...(got?.findings || []));
    }
    reading.checkFailed = failed > 0 || cut;
    reading.findings = reading.findings.filter((f, i, a) => a.findIndex((g) => g.evidenceQuote === f.evidenceQuote) === i).slice(0, money ? 8 : 5);
    /* 模型和代码挑到同一句时只留模型那条，它说得更具体。 */
    const same = (a, b) => a.includes(b) || b.includes(a);
    const bare = (s) => String(s).replace(/\s+/g, ' ').replace(/^…|…$/g, '').trim();
    reading.notes = reading.notes.filter((n) => !reading.findings.some((f) => same(bare(n.quote), bare(f.evidenceQuote))));
  }
  return reading;
}

/* ---------------- 对照：到了什么、没到什么 ---------------- */

const howMany = (text) => {
  const m = text.match(/\b(?:last|past|previous)\s+(\d+|twelve|six|three|two)\s+(months?|(?:fiscal |calendar )?years?)\b/i) || (/\b(?:last|past) (?:fiscal |calendar )?year\b/i.test(text) ? ['', '12', 'months'] : null);
  if (!m) return 0;
  const n = { twelve: 12, six: 6, three: 3, two: 2 }[m[1].toLowerCase()] || Number(m[1]);
  return /year/i.test(m[2]) ? n * 12 : n;
};
const monthName = (ym) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 逐项对照。files 是这次索取到目前为止收到的全部文件，不只这一封。 */
export function compare(items, files) {
  const read = files.filter((f) => f.reading);
  return items.map((item) => {
    const sources = [];
    const missing = [];
    for (const type of item.types) {
      const hits = read.flatMap((f) => f.reading.found.filter((x) => x.type === type).map((x) => ({ ...x, filename: f.filename })));
      /* 没读成的文件只看得到名字，名字对上也算个线索，但要说明只是名字。 */
      const named = hits.length ? [] : files.filter((f) => !f.reading && TYPE[type].doc.test(nameWords(f.filename))).map((f) => ({ type, filename: f.filename, byName: true }));
      const best = [...hits.filter((h) => !h.byName), ...hits.filter((h) => h.byName), ...named].slice(0, 3);
      if (best.length) sources.push(...best); else missing.push(type);
    }
    let months = null;
    if (item.types.includes('bank') && !missing.includes('bank')) {
      const want = howMany(item.text);
      const have = [...new Set(read.flatMap((f) => f.reading.months || []))].sort();
      if (want && have.length && have.length < want) months = { want, have };
    }
    const status = !item.types.length ? 'unsure' : !sources.length ? 'missing' : missing.length || months ? 'part' : 'came';
    return { ...item, status, sources, missing, months };
  });
}

/* ---------------- 说给用户听 ---------------- */

const pageList = (list) => {
  const n = [...new Set(list)].sort((a, b) => a - b);
  const runs = [];
  for (const x of n) { const r = runs.at(-1); if (r && x === r[1] + 1) r[1] = x; else runs.push([x, x]); }
  return `${n.length > 1 ? 'pages' : 'page'} ${runs.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ')}`;
};
const WHY = {
  password: 'it needs a password. Ask them for a copy without one.',
  damaged: 'it would not open. Ask them to send it again.',
  empty: 'there is no text in it.',
  unclear: 'the scan is too faint or blurry to read.',
  heic: 'it is an iPhone photo format we cannot open. Forward it to us as a JPEG or a screenshot.',
  zip: 'it is a zip file. Open it and forward us the files inside.',
  type: 'we cannot open this kind of file. Ask for a PDF.',
  size: 'it is too large for us to open.',
  files: `we read ${READING.maxFiles} files from one email. Forward this one to us by itself and we will read it.`,
  limit: `we read up to ${READING.maxScannedPages} scanned pages from one email. Forward this one to us by itself and we will read it.`,
  link: 'they sent a link, and we do not open links. Download the files and forward them to us.',
  broken: 'something went wrong on our side. Forward it to us again.',
};
const isImage = (f) => /^image\//.test(f.mime_type || '') || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.filename);

/** 没读到、没读清的地方。这一段是这个功能的要点：宁可多说，不装懂。 */
export function gaps(files) {
  const out = [];
  for (const f of files) {
    if (!f.reading) { out.push(`${f.filename}: ${WHY[f.error_code] || WHY.broken}`); continue; }
    const r = f.reading;
    const blurry = r.unread.filter((u) => u.why !== 'limit').map((u) => u.page);
    const over = r.unread.filter((u) => u.why === 'limit').map((u) => u.page);
    if (blurry.length) out.push(`${f.filename}: could not read ${pageList(blurry)}.`);
    if (over.length) out.push(`${f.filename}: did not get to ${pageList(over)}. ${over[0] > READING.maxTextPages ? 'It is a very long file.' : `We read up to ${READING.maxScannedPages} scanned pages from one email.`}`);
    if (r.unclear.length) out.push(isImage(f) || !r.total ? `${f.filename}: some words were not clear.` : `${f.filename}: some words on ${pageList(r.unclear)} were not clear.`);
    if (r.cut) out.push(`${f.filename}: we read only the first part. It is long.`);
    if (r.checkFailed) out.push(r.money === false ? `${f.filename}: we did not look through all of it for things worth a question.` : `${f.filename}: we did not check all of the figures.`);
    if (!r.found.length && !isImage(f)) out.push(`${f.filename}: we could not tell what kind of document this is.`);
  }
  return out;
}

const at = (x) => [x.filename, x.where].filter(Boolean).join(', ');
const cameLine = (s) => (s.byName ? `${s.filename} (going by its name only)` : `${at(s)}${s.quote ? `: “${s.quote}”` : ''}`);
const partNote = (i, who = 'you') => [
  i.missing.length ? `not seen: ${i.missing.map((t) => TYPE[t].label).join(', ')}` : '',
  i.months ? `bank statements seen for ${i.months.have.map(monthName).join(', ')}; ${who} asked for ${i.months.want} months` : '',
].filter(Boolean).join('; ');
const stillWanted = (i) => (i.status === 'missing' ? i.text : [
  ...i.missing.map((t) => TYPE[t].label),
  ...(i.months ? [`the bank statements for the other months (I have ${i.months.have.map(monthName).join(', ')})`] : []),
].join('; '));

/** 原信的落款照抄；认不出就留一条线让他自己签。 */
export function signature(letter) {
  const lines = String(letter || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim());
  const from = lines.findLastIndex((l) => /^(?:please reply (?:to (?:this email|all)|in writing, by email or letter)[^a-z]*(?:thank you\.)?|sincerely,?|thank you[,.]?|regards,?|best(?: regards)?,?)$/i.test(l));
  const got = from >= 0 ? lines.slice(from + 1).filter((l) => l && !/^_+$|^--$|^sent (?:from|via)/i.test(l)).slice(0, 3) : [];
  return got.length && got.every((l) => l.length <= 100) ? got : ['_'.repeat(28)];
}

/** 只要缺的那几样的下一封。不引法条、不加期限外的后果：原来的信和各自的流程里已经有了。 */
export function chaseLetter(c, rows, files) {
  const lacking = rows.filter((r) => r.status === 'missing' || r.status === 'part').map(stillWanted).filter(Boolean);
  const unclear = files.filter((f) => (f.reading ? f.reading.unread.some((u) => u.why === 'unclear') || f.reading.unclear.length : ['password', 'damaged', 'unclear', 'type'].includes(f.error_code)));
  if (!lacking.length && !unclear.length) return null;
  const got = files.filter((f) => f.reading).map((f) => f.filename);
  const n = lacking.length;
  return [
    `On ${human(c.sent)} I asked for records in writing.${got.length ? ` Thank you for sending ${got.slice(0, 6).join(', ')}${got.length > 6 ? ` and ${got.length - 6} more` : ''}.` : ''}`,
    ...(n ? ['', 'I have not found these in what you sent:', '', ...lacking.map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1).replace(/[.;\s]+$/, '')}.`), '',
      'Please send them. If one of them does not exist, or you are holding it back, please tell me which one and why. If I missed it, please tell me the file and page.'] : []),
    ...(unclear.length ? ['', `I could not read ${unclear.length > 1 ? 'these files' : 'this file'}. Please send a clear copy:`, '', ...unclear.map((f) => {
      const p = f.reading ? [...f.reading.unread.filter((u) => u.why === 'unclear').map((u) => u.page), ...(f.reading.total ? f.reading.unclear : [])] : [];
      return `- ${f.filename}${p.length ? `, ${pageList(p)}` : ''}`;
    })] : []),
    '', 'The rest of my request stays open.', '', 'Please reply to this email.', '',
    ...signature(c.letter),
  ].join('\n');
}

const TAGS = { ES: 'DONE', FU: 'DONE', PR: 'GOT THEM', CR: 'GOT THEM' };
const caseTag = (c) => { const [kind, ref] = c.case_key.split(':'); return TAGS[kind] ? ` [FG-${kind}-${ref}]` : ''; };
export const chaseSubject = (c) => `Still missing: ${clip(c.subject || 'my records request', 80)}${caseTag(c)}`;
export const isChase = (subject) => /^\s*still missing:/i.test(String(subject || ''));

/** 读出的要点：给本人的信和发给每一户的背景用同一份。 */
const notesOf = (files) => files.filter((f) => f.reading).flatMap((f) => [
  ...f.reading.notes.map((x) => ({ ...x, filename: f.filename, say: POINTERS.find(([k]) => k === x.kind)[1] })),
  ...f.reading.findings.map((x) => ({ filename: f.filename, where: x.sourceLocation.replace(/^\[|\]$/g, '').replace(/\], \[/g, ', ').replace(/^Page/, 'page'), quote: clip(x.evidenceQuote, 220), scan: f.reading.scanned.length > 0,
    say: x.kind === 'possible_duplicate' ? 'The same entry may be listed twice. That does not show it was paid twice.' : x.whatStandsOut || 'Worth a question.', ask: x.kind === 'possible_duplicate' ? 'Are these separate payments, installments or a reversal?' : x.questionToAsk })),
]);

/** 信里写着哪个小区：我们的信开头都是 “To the Board of Directors and the manager, 某某”。 */
export const hoaOf = (letter) => squash(String(letter || '').match(/^\s*To the Board(?: of Directors)?(?: and (?:the )?manager)?(?:,| of)\s+(.+)$/im)?.[1]).slice(0, 200);

/** 打开“问问每一户”时先填好的内容（2026-12-23）。背景照摘要原样：要了什么、来了什么、原文哪几句，不替他下结论；没来过文件就只写哪天问了哪几样、到今天没有答复。
 *  问题和选项只是不带立场的默认，他自己改。原件不公开：邻居想看文件，回信就到他那里。 */
export function everyHomeDraft(c, files, today) {
  const read = files.filter((f) => f.reading);
  const rows = compare(c.items, files);
  const list = (rs, line) => rs.slice(0, 12).map((r) => `- ${line(r)}`);
  const item = (r) => clip(r.text.replace(/^(?:please\s+)?(?:(?:send|give|provide|email|share with)\s+(?:me\s+)?|i (?:need|want|would like)\s+(?:to (?:see|get|have)\s+)?)/i, ''), 160);
  const names = (r) => [...new Set(r.sources.map((s) => s.filename))].join(', ');
  // 邻居会照着这段投意见：只来了一部分的写明缺哪样，看不出来的也列出来，不能写成“到了”或悄悄漏掉。
  const here = rows.filter((r) => r.sources.length);
  const out = rows.filter((r) => !r.sources.length && r.status === 'missing');
  const unsure = rows.filter((r) => !r.sources.length && r.status !== 'missing');
  const got = (r) => `${item(r)} (${names(r)}${r.status === 'part' ? `; only part of it, ${partNote(r, 'I')}` : ''})`;
  const vote = ownersVote([c.letter, ...rows.map((r) => r.text)].join('\n'));
  const [name = '', home = ''] = signature(c.letter).map((x) => (/^_+$/.test(x) ? '' : x));
  let background;
  let question;
  let choices;
  if (!files.length) {
    background = [`On ${human(c.sent)} I asked in writing for these records:`, ...list(rows, item), '', `As of ${human(today)} I have not received them.`];
    question = vote ? 'Would you like to see these records before you vote?' : 'Should these records go to every owner?';
    choices = ['Yes, send them to every owner', 'Yes, show them to any owner who asks', 'No, there is no need'];
  } else {
    // 要过的每一样都落在下面三段之一，不再先列一遍。
    const parts = [`On ${human(c.sent)} I asked for records in writing.`,
      ...(here.length ? ['', 'What came:', ...list(here, got)] : read.length ? ['', `What came: ${read.map((f) => f.filename).join(', ')}`] : ['', `Files came that could not be read: ${files.map((f) => f.filename).slice(0, 6).join(', ')}`]),
      ...(out.length ? ['', 'Not found in what came:', ...list(out, item)] : []),
      ...(unsure.length ? ['', 'Could not tell from the files whether these came:', ...list(unsure, item)] : [])];
    const end = ['', 'An AI assistant did a first read and matched files by name and heading, so check the page before you rely on it. If you want a file that is not on your page, reply to the email with your page and I will send it.'];
    // 背景最多四千字：先保住清单和结尾，要点放得下几条放几条。
    const notes = [];
    for (const x of notesOf(files)) {
      const lines = [`- ${at(x)}: “${x.quote}”`, `  ${x.say}`];
      if ([...parts, '', 'From the documents:', ...notes, ...lines, ...end].join('\n').length > 3900 || notes.length >= 16) break;
      notes.push(...lines);
    }
    background = [...parts, ...(notes.length ? ['', 'From the documents:', ...notes] : []), ...end];
    question = vote ? 'Do you have what you need to decide on the vote?' : 'Now that these records are here, what should happen next?';
    choices = vote ? ['Yes, hold the vote as planned', 'Give owners time with these records first, then vote', 'Hold a meeting to go over them first, then vote']
      : ['The board goes over them with owners at a meeting', 'The board answers owners’ questions in writing', 'Nothing more is needed'];
  }
  return { hoaName: c.hoa || hoaOf(c.letter), name, home: home.split(',')[0].trim(), email: c.owner_email, question, choices, background: background.join('\n').slice(0, 4000) };
}

/** 发给本人的那封。files：到目前为止的全部；fresh：这一封带来的。 */
export function readingMail(c, files, fresh) {
  const rows = compare(c.items, files);
  const by = (s) => rows.filter((r) => r.status === s);
  const known = rows.filter((r) => r.types.length);
  const came = by('came').length;
  const kind = c.case_key.split(':')[0];
  const all = known.length > 0 && came === known.length;
  const notes = notesOf(fresh).slice(0, 12);
  const missed = gaps(fresh);
  const letter = chaseLetter(c, rows, files);
  const nothing = !fresh.some((f) => f.reading);
  /* 材料到了一个人手里，这件事还没完：下一步是让每一户看到。 */
  const every = nothing ? '' : everyHomeUrl(c.case_key);
  const subject = nothing ? 'We could not read what they sent' : all ? 'Everything you asked for seems to be here' : known.length ? `${came} of ${known.length} things you asked for came` : 'We read what they sent';
  return {
    subject: `${subject}${caseTag(c)}`,
    body: [
      `${c.last_from && c.last_from !== c.owner_email ? `${c.last_from} answered` : 'You forwarded the answer to'} your request of ${human(c.sent)}${c.subject ? ` (${clip(c.subject, 80)})` : ''}. Our AI assistant did a first read of ${fresh.length === 1 ? fresh[0].filename : `${fresh.length} files`}. Only you get this email.`,
      ...(by('missing').length ? ['', 'NOT FOUND', ...by('missing').map((r) => `- ${clip(r.text, 200)}`)] : []),
      ...(by('part').length ? ['', 'PARTLY HERE', ...by('part').flatMap((r) => [`- ${clip(r.text, 200)}`, `  ${partNote(r)}`, ...r.sources.map((s) => `  in ${cameLine(s)}`)])] : []),
      ...(by('came').length ? ['', 'LOOKS LIKE IT CAME', ...by('came').flatMap((r) => [`- ${clip(r.text, 200)}`, ...r.sources.map((s) => `  in ${cameLine(s)}`)])] : []),
      ...(by('unsure').length ? ['', 'LOOK FOR THESE YOURSELF. We cannot tell from the files', ...by('unsure').map((r) => `- ${clip(r.text, 200)}`)] : []),
      ...(notes.length ? ['', 'LOOK AT THESE FIRST', ...notes.flatMap((x) => [`- ${x.say}`, `  ${at(x)}${x.scan ? ' (read from a scan, so check the page)' : ''}: “${x.quote}”`, ...(x.ask ? [`  You could ask: ${x.ask}`] : [])])] : []),
      ...(missed.length ? ['', 'WHAT WE COULD NOT READ WELL', ...missed.map((x) => `- ${x}`)] : []),
      '', 'This is a first read, not an audit or legal advice. We match files by their names and headings, so open a page before you rely on it.',
      ...(letter ? ['', 'YOUR NEXT LETTER', 'It asks only for what is missing. You send it yourself.', `Open it ready to send: ${mailtoHref({ to: (c.to_emails || []).filter((x) => x !== c.owner_email), subject: chaseSubject(c), body: letter })}`, '', '---', letter, '---'] : []),
      ...(every ? ['', 'SEND IT TO EVERY HOME', 'If this concerns the other owners too, this page is filled in with what you asked for, what came and the lines above. You choose the question, every home answers on its own page, you pick which files they can open, and you can bring the board in to see the count. With no owner list you get one link to pass on. Nothing goes out until you send it.', every] : []),
      ...(TAGS[kind] ? ['', all ? `If that is everything, reply ${TAGS[kind]} and we stop the reminders.` : `When you have everything, reply ${TAGS[kind]}.`] : []),
      ...(kind === 'PR' && !all ? ['If they will not send the rest, reply REFUSED and their reason, and we write the next step.'] : []),
      '', 'FretGone',
    ].join('\n'),
  };
}

/* ---------------- 认出是哪次索取 ---------------- */

const ANY_TAG = /\[FG-(ES|PR|FU|CR)-([a-z0-9]{6,12})\]/i;
export const recordsTag = (subject) => { const m = String(subject || '').match(ANY_TAG); return m ? `${m[1].toUpperCase()}:${m[2].toLowerCase()}` : null; };
const bareSubject = (s) => squash(String(s || '').replace(/\[FG-[^\]]+\]/g, '').replace(/^(?:\s*(?:re|fwd?|fw)\s*:)+/i, '')).toLowerCase();
const headerOf = (m) => new Map((m?.payload?.headers || []).map((x) => [String(x.name || '').toLowerCase(), String(x.value || '')]));

/** 功能自己的案子里取出：谁要的、要了什么、哪天要的、写给谁。不是要文件的案子返回 null。 */
export async function loadCase(db, key) {
  const [kind, ref] = key.split(':');
  const made = (r) => (r && r.items.some((i) => i.types.length) ? { case_key: key, ...r } : null);
  if (kind === 'ES') {
    const [c] = await db`select owner_email, recipients, subject, letter, to_char(sent_on,'YYYY-MM-DD') as sent from fretgone.escalation_case where reference=${ref}`;
    return made(c && asksForRecords(c.letter) ? { owner_email: c.owner_email, to_emails: c.recipients || [], subject: c.subject, letter: c.letter, sent: c.sent, items: askedItems(c.letter) } : null);
  }
  if (kind === 'PR') {
    const [c] = await db`select owner_email, recipients, facts, to_char(sent_on,'YYYY-MM-DD') as sent from fretgone.public_records_case where reference=${ref}`;
    const f = c?.facts || {};
    return made(c && { owner_email: c.owner_email, to_emails: c.recipients || [], subject: 'Public records request', letter: ['Sincerely,', f.name, f.home, f.phone].filter(Boolean).join('\n'), sent: c.sent,
      items: (f.items || []).map((x) => x.replace(/^\d{1,2}\.\s*/, '')).map((text) => ({ text, types: typesAsked(text) })) });
  }
  if (kind === 'FU') {
    const [c] = await db`select owner_email, owner_name, home, hoa_name, manager_email, need, to_char(emailed_on,'YYYY-MM-DD') as sent from fretgone.follow_up_case where reference=${ref}`;
    return made(c && { owner_email: c.owner_email, to_emails: [c.manager_email].filter(Boolean), subject: 'Owner request', letter: ['Sincerely,', c.owner_name, c.home].filter(Boolean).join('\n'), sent: c.sent, items: [{ text: c.need || '', types: typesInAsk(c.need) }], hoa: c.hoa_name || '' });
  }
  const [c] = await db`select owner_email, hoa_name, records, to_char(coalesce(request_sent_on, created_at::date),'YYYY-MM-DD') as sent from fretgone.court_records_case where reference=${ref}`;
  return made(c && { owner_email: c.owner_email, to_emails: [], subject: 'HOA records request', letter: '', sent: c.sent, items: (c.records || []).map((text) => ({ text, types: typesAsked(text) })), hoa: c.hoa_name || '' });
}

/** 没带编号的邮件线：线上第一封“抄送我们、写给别人、要文件”的信就是那次索取。 */
export function findAsk(entries, mailbox) {
  for (const m of [...(entries || [])].sort((a, b) => Number(a.internalDate || 0) - Number(b.internalDate || 0))) {
    const h = headerOf(m);
    const sender = parseMailboxAddress(h.get('from'));
    const people = [...parseAddressList(h.get('to')), ...parseAddressList(h.get('cc'))];
    const others = people.filter((a) => a !== mailbox && a !== sender);
    if (!sender || sender === mailbox || !people.includes(mailbox) || !others.length) continue;
    const letter = String(m.bodyText || '').split(/\n(?:On .{1,200}wrote:|From:\s|[- ]{2,}Forwarded message)/i)[0].trim();
    if (!asksForRecords(letter)) continue;
    return { case_key: `TH:${m.threadId}`, owner_email: sender, to_emails: others.slice(0, 6), subject: squash(h.get('subject')).slice(0, 140), letter: letter.slice(0, 6000), sent: new Date(Number(m.internalDate || Date.now())).toISOString().slice(0, 10), items: askedItems(letter) };
  }
  return null;
}

/**
 * 这封信回的是哪次索取。先看标题里的编号，再看同一条邮件线，最后看人：
 * 收件方换了标题另写一封，或本人从别的线转来时，只有刚好一件对得上才认；对不上就不猜，免得把别人的材料发错人。
 */
export async function findCase(db, { message, subject, sender, recipients, mailbox, thread }) {
  const tagged = recordsTag(subject);
  if (tagged) return loadCase(db, tagged);
  if (/\[FG-/i.test(subject || '')) return null;
  const [line] = await db`select subject from fretgone.gmail_inbound_email where gmail_thread_id=${message.threadId || ''} and subject ~* ${'\\[FG-(ES|PR|FU|CR)-'} order by received_at limit 1`;
  if (line) return loadCase(db, recordsTag(line.subject));
  const origin = findAsk(await thread(), mailbox);
  if (origin) return origin;
  /* 对方另写一封：本人必须也在收件人里。本人转来：发件人就是本人。 */
  const rows = await db`select reference, owner_email, recipients, subject from fretgone.escalation_case where created_at > now() - interval '120 days' and (owner_email=${sender} or (owner_email = any(${db.array(recipients)}::text[]) and ${sender} = any(recipients))) order by created_at desc limit 20`;
  const cases = [];
  for (const r of rows) { const c = await loadCase(db, `ES:${r.reference}`); if (c) cases.push(c); }
  const same = cases.filter((c) => bareSubject(c.subject) === bareSubject(subject));
  const pick = same.length ? same : cases;
  return pick.length === 1 ? pick[0] : null;
}

/* 附件很多时常改发网盘或门户链接。只认这几家，不把签名里的网站当成材料。 */
const FILE_LINK = /https?:\/\/(?:[\w-]+\.)*(?:dropbox\.com|drive\.google\.com|docs\.google\.com|sharepoint\.com|1drv\.ms|onedrive\.live\.com|box\.com|wetransfer\.com|we\.tl|sharefile\.com|govqa\.us|nextrequest\.com|appfolio\.com|buildium\.com|caliber\.cloud|townsq\.io|condocerts\.com|homewisedocs\.com)\/[^\s<>")\]]+/gi;
const ownPart = (body) => String(body || '').replace(/\r\n?/g, '\n').split('\n').filter((l) => !/^\s*>/.test(l)).join('\n').split(/\n\s*On .{5,200}wrote:/)[0];

/** 要读的附件：跳过签名里的小图标、名片和日历。 */
export const readableParts = (payload) => collectAttachmentParts(payload)
  .map((p, index) => ({ ...p, index }))
  .filter((p) => !/\.(?:ics|vcf|p7s|asc|sig|eml)$/i.test(p.filename) && !/calendar|vcard|signature|rfc822/.test(p.mimeType) && !(/^image\//.test(p.mimeType) && p.declaredSize < 20_000));

/**
 * 每封新来信都过一下：是不是有人交来了要过的材料。只登记，不在这里读（读在收信事务外面做）。
 * 返回登记了几个文件。
 */
export async function noteReceived({ db, message, subject, body, sender, to, cc, mailbox, thread, today }) {
  if (!sender || sender === mailbox || /^(?:mailer-daemon|postmaster)@/i.test(sender)) return 0;
  const recipients = [...new Set([...parseAddressList(to), ...parseAddressList(cc)])];
  const parts = readableParts(message.payload);
  const links = [...new Set((ownPart(body).match(FILE_LINK) || []))].slice(0, 3);
  const chase = isChase(subject) && recordsTag(subject)?.startsWith('ES:');
  if (!parts.length && !links.length && !chase) return 0;
  /* 只有链接时，光凭人和线去猜不值得：要有编号或在登记过的线上。 */
  const c = await findCase(db, { message, subject, sender, recipients, mailbox, thread: parts.length ? thread : async () => [] });
  if (!c) return 0;
  const others = recipients.filter((x) => x !== mailbox && x !== sender);
  if (sender === c.owner_email) {
    /* 本人把催件信发出去了：14 天的钟按这一封重新走，下次提醒引的是缺的那几样。 */
    if (chase && others.length) await db`update fretgone.escalation_case set letter=${ownPart(body).trim().slice(0, 6000)}, sent_on=${today}, follow_due=${today}::date + 14, stage='waiting', updated_at=now() where reference=${c.case_key.slice(3)} and stage <> 'closed'`;
    /* 写给别人的信，附件是他自己的材料；只有单独转给我们的才是收回来的。 */
    if (others.length) return 0;
  }
  const from = sender === c.owner_email ? null : sender;
  const rows = [
    ...parts.map((p, i) => ({ part: p.index, filename: p.filename, mime: p.mimeType, size: p.declaredSize || 0, error: i >= READING.maxFiles ? 'files' : p.declaredSize > READING.maxBytes ? 'size' : null })),
    ...links.map((l, i) => ({ part: 1000 + i, filename: new URL(l).hostname, mime: 'link', size: 0, error: 'link' })),
  ];
  if (!rows.length) return 0;
  await db`insert into fretgone.received_case (case_key, owner_email, to_emails, subject, letter, items, sent_on, last_from)
    values (${c.case_key}, ${c.owner_email}, ${db.array([...new Set([...c.to_emails, from].filter(Boolean))].slice(0, 6))}::text[], ${c.subject || ''}, ${c.letter || ''}, ${db.json(c.items)}, ${c.sent}, ${sender})
    on conflict (case_key) do update set last_from=excluded.last_from, to_emails=excluded.to_emails, updated_at=now()`;
  for (const r of rows) await db`insert into fretgone.received_file (case_key, gmail_message_id, part, filename, mime_type, byte_size, status, error_code)
    values (${c.case_key}, ${message.id}, ${r.part}, ${r.filename}, ${r.mime}, ${r.size}, ${r.error ? 'unread' : 'pending'}, ${r.error}) on conflict (gmail_message_id, part) do nothing`;
  return rows.length;
}

/* ---------------- 读，然后发 ---------------- */

/** 读一个登记过的文件。网关不通会重试，最多三次；读不了的记原因，报告里照实说。 */
async function readNext({ sql, fetchPart, read, check, today }) {
  const [f] = await sql`update fretgone.received_file set status='reading', attempts=attempts+1, updated_at=now()
    where id=(select id from fretgone.received_file where attempts < 3 and (status='pending' or (status='reading' and updated_at < now() - interval '20 minutes')) order by id for update skip locked limit 1)
    returning id, case_key, gmail_message_id, part, filename, mime_type, attempts`;
  if (!f) return false;
  try {
    const [used] = await sql`select coalesce(sum(jsonb_array_length(reading->'scanned')),0)::int as n from fretgone.received_file where gmail_message_id=${f.gmail_message_id} and reading is not null`;
    const bytes = await fetchPart(f.gmail_message_id, f.part);
    const doc = await read({ filename: f.filename, mimeType: f.mime_type, bytes, scansLeft: Math.max(0, READING.maxScannedPages - used.n) });
    if (doc.usd) await sql`insert into fretgone.ai_spend (day, purpose, usd) values (${today}, 'received_records', ${doc.usd})`.catch(() => {});
    const reading = doc.status === 'read' ? await digest({ filename: f.filename, doc, today, check }) : null;
    await sql`update fretgone.received_file set status=${reading ? 'read' : 'unread'}, error_code=${doc.why}, sha256=${doc.sha256}, reading=${reading ? sql.json(reading) : null}, updated_at=now() where id=${f.id}`;
  } catch (e) {
    const last = f.attempts >= 3;
    console.error(`received file ${last ? 'given up' : 'will retry'}:`, f.id, e.message);
    await sql`update fretgone.received_file set status=${last ? 'unread' : 'pending'}, error_code=${last ? 'broken' : null}, updated_at=now() where id=${f.id}`;
    if (!last) return false; /* 网关多半还不通，下一轮再试 */
  }
  return true;
}

/** 一封来信的文件都读完了，就给本人发一封。先占住再发，绝不重复发。 */
async function sendReady({ sql, send }) {
  const ready = await sql`select distinct f.case_key, f.gmail_message_id from fretgone.received_file f
    where not exists (select 1 from fretgone.received_file p where p.gmail_message_id=f.gmail_message_id and p.status in ('pending','reading'))
      and not exists (select 1 from fretgone.received_report r where r.gmail_message_id=f.gmail_message_id) limit 10`;
  for (const r of ready) {
    const [mine] = await sql`insert into fretgone.received_report (gmail_message_id, case_key, status) values (${r.gmail_message_id}, ${r.case_key}, 'sending') on conflict do nothing returning gmail_message_id`;
    if (!mine) continue;
    const [c] = await sql`select case_key, owner_email, to_emails, subject, letter, items, last_from, to_char(sent_on,'YYYY-MM-DD') as sent from fretgone.received_case where case_key=${r.case_key}`;
    const files = await sql`select gmail_message_id, filename, mime_type, status, error_code, reading from fretgone.received_file where case_key=${r.case_key} and status in ('read','unread') order by id`;
    const status = await send(reportTo(c), readingMail(c, files, files.filter((f) => f.gmail_message_id === r.gmail_message_id))).then(() => 'sent', (e) => {
      console.error('received records report not sent:', e.message);
      return e?.outcome === 'rejected' ? 'failed' : 'unknown';
    });
    await sql`update fretgone.received_report set status=${status}, updated_at=now() where gmail_message_id=${r.gmail_message_id}`;
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('received_records', ${status === 'sent' ? 'report_sent' : 'report_failed'}, ${r.case_key})`.catch(() => {});
  }
  return ready.length;
}

/** 收信程序每轮叫一次，和收信分开跑：几十页扫描件要读一两分钟，不能挡住紧急报修。 */
export async function receivedClock(deps) {
  await deps.sql`update fretgone.received_file set status='unread', error_code='broken', updated_at=now() where status='reading' and attempts >= 3 and updated_at < now() - interval '20 minutes'`;
  for (let i = 0; i < 20; i++) if (!(await readNext(deps))) break;
  return sendReady(deps);
}
