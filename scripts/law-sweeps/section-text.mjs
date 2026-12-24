// 把扫描到的条号对应的原文从本地法条库摘出来，给网站 AI 用（2026-12-21：扫描结果只有条号，AI 不敢据此说话，又去联网）。
// 不调模型、不联网。用法：LAW_DB=<本地法条库> node scripts/law-sweeps/section-text.mjs → 写 lib/fretgone/brain/section-text.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SWEEPS } from '../../workers/gmail/law-sweeps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAW = process.env.LAW_DB || path.resolve(HERE, '../../.lawdb');
// 要带原文的主题：键名、在主题标题里认它的词、正文里必须出现的词（用来排除认错的条号）。
const TOPICS = [{ key: 'maintenance', topic: /维修责任归谁/, about: /repair|maintenan|maintain|upkeep|damage/i }, { key: 'lateFees', topic: /滞纳金和利息/, about: /late (fee|charge|payment)s?|late assessment|rate of interest|bears? interest|interest (at|rate|not)/i, deep: true }, { key: 'assessments', topic: /特别摊派和会费上涨/, about: /special assessment|assessment increase|increase[sd]? (in )?(the )?(regular |annual )?assessments?|reserve (study|fund|account)|approval of (a majority|the owners)|ratif/i, deep: true }, { key: 'architecture', topic: /建筑改造、围栏、景观审批/, about: /architectural|solar|\bflag|antenna|drought|xeriscap|landscap|design review|fence|exterior (change|alteration)|charging station/i, deep: true }, { key: 'governing', topic: /改声明书、章程和规则/, about: /amend(ed|ment|ments)? (of |to )?(the )?(declaration|bylaws)|declaration (may|can) be amended|adopt(ing|ion)?,? (of )?(a |new )?rules?|before adopting|rulemaking|(copy|copies) of (the )?(declaration|bylaws|governing documents)/i, deep: true, head: /amend|bylaws|rule|governing/i }, { key: 'meetings', topic: /董事会会议要不要公开/, about: /meetings? (of the (board|executive board|unit owners|association|members))|board meetings?|notice of (the |each |any )?meeting|prox(y|ies)|absentee ballot|remov(e|al of) (a |any )?(director|member of the (executive )?board)|quorum/i, deep: true, head: /meeting|vot|prox|elect|remov|board|quorum|director/i }, { key: 'manager', topic: /物业管理公司：经理/, about: /(community association |association )?manag(er|ing agent|ement (company|contract|agreement))|terminat(e|ion) of (contracts|the contract)/i, deep: true, head: /manag|terminat|contract|records/i }, { key: 'conflict', topic: /董事利益冲突/, about: /conflict of interest|fiduciar|good faith|standard of (care|conduct)|interested (director|transaction)/i, deep: true, head: /conflict|director|officer|standard|conduct|duties|board/i }];

const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).map((f) => path.join(dir, f)) : []);
const slugOf = (name) => name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');
const textsFor = (name, url) => {
  const slug = slugOf(name), act = url.split('/').filter(Boolean).pop();
  const all = [...files(path.join(LAW, 'hopb')).filter((f) => path.basename(f).startsWith(`${slug}-`)), ...files(path.join(LAW, 'web', slug))];
  // 扫描时记下的那部法排在前面。
  return all.sort((a, b) => Number(path.basename(b).startsWith(act)) - Number(path.basename(a).startsWith(act)));
};

/** 找“以这个条号开头”的段落；目录行后面跟的是别的标题，正文后面跟的是句子，取句子最多的一处。 */
// deep：要的那句常在很长一条的后面（如留置权那条里的利息上限），条号也常带款号。取标题加上那句前后的一段。
function sectionIn(raw, number, about, deep) {
  const n = number.replace(/^(§|RCW)\s*/, '').replace(/^§\s*/, '').replace(deep ? /\(.*$/ : /$^/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[-–]/g, '[-–]');
  const at = new RegExp(`^[ \\t]*(?:§+\\s*|Section\\s+|Sec\\.\\s*)?${n}(?![\\d])[^\\n]*`, 'gim');
  let best = null;
  for (const m of raw.matchAll(at)) {
    let body = raw.slice(m.index, m.index + (deep ? 14000 : 2600));
    // 到下一个条号行为止：目录行一截就只剩标题，自然被淘汰。
    const next = body.slice(m[0].length).search(/\n[ \t]*(?:§+\s*|Sec\.\s*|Section\s+)?\d{1,3}[A-Z]?(?:\.\d+)?[-.–:]\d[\dA-Z.–-]*\s*[A-Z–—-]/);
    if (next >= 0) body = body.slice(0, m[0].length + next);
    const sentences = (body.match(/[a-z]{3,}[.;:]\s/g) ?? []).length;
    if (body.length >= 250 && sentences >= 2 && about.test(deep ? body : body.slice(0, 300)) && (body.match(/\b\d{4}\. [A-Z]|\b\d{3}[–-][A-Z]{1,2} /g) ?? []).length < 3 && (!best || sentences > best.sentences)) best = { sentences, body };
  }
  if (best && deep) {
    const i = best.body.search(about);
    if (i < 0) return null;
    if (i > 1000) best.body = `${best.body.slice(0, 150)} … ${best.body.slice(i - 300, i + 1000)}`;
  }
  return best && best.body.replace(/&#x?[0-9a-f]+;/gi, ' ').replace(/\s+/g, ' ').replace(/Effective: .{0,200}?Authenticated PDF\s*/, '').trim().slice(0, 1400);
}

// 只管一部分房子的法：它自己的适用条款原句放在最前面，免得被当成全州通用（2026-12-24 线上把只管 1994 年前公寓的 §81.204 当成德州公寓法讲）。
const SCOPE = { maintenance: { Minnesota: 'Sec. 515B.2-109(c) (which part of a pipe belongs to whom): Unless otherwise provided in the declaration, if any chute, flue, duct, wire, pipe, conduit, bearing wall, bearing column, or other fixture or improvement: (i) serves one or more but fewer than all units and is located wholly or partially outside the unit boundaries, it is a limited common element allocated solely to the unit or units served; (ii) serves all units or any portion of the common elements, it is a part of the common elements; or (iii) serves only the unit and is located wholly within the unit boundaries, it is a part of the unit. Sec. 515B.3-115(e)(1) (who is charged): Unless otherwise required by the declaration: any common expense associated with the maintenance, repair, or replacement of a limited common element shall be assessed against the units to which that limited common element is assigned, equally, or in any other proportion the declaration provides. ', Texas: 'Sec. 81.0011. APPLICABILITY. (a) This chapter applies only to a condominium regime created before January 1, 1994. A condominium regime created on or after January 1, 1994, is governed by Chapter 82 . ' } };
const out = {};
for (const t of TOPICS) {
  const sweep = SWEEPS.find((s) => t.topic.test(s.topic));
  out[t.key] = {};
  const missed = [];
  for (const [state, w] of Object.entries(sweep.where)) {
    // 这几州摘到的是解读文章或别的条，不是这一条原文
    if (t.key === 'assessments' && ['Arkansas', 'Colorado', 'Massachusetts', 'Puerto Rico'].includes(state)) continue;
    if (t.key === 'architecture' && ['Connecticut', 'Massachusetts'].includes(state)) continue;
    if (t.key === 'governing' && ['Arkansas', 'Connecticut', 'Maine', 'Mississippi'].includes(state)) continue;
    if (t.key === 'meetings' && ['Kentucky', 'Michigan', 'Oregon'].includes(state)) continue;
    if (t.key === 'conflict' && ['Colorado', 'Hawaii', 'Illinois', 'Minnesota', 'Oregon'].includes(state)) continue;
if (!w.has || !/\d/.test(w.has)) continue;
    let text = '';
    for (const f of textsFor(state, w.url)) if ((text = sectionIn(fs.readFileSync(f, 'utf8'), w.section || w.has, t.about, t.deep) || '')) break;
    // 标题不是讲这件事的（如共有部分重新分配），宁可不带
    if (t.head && !t.head.test(text.slice(0, 160))) text = '';
    if (text) out[t.key][state] = { section: w.section || w.has, url: w.url, text: `${SCOPE[t.key]?.[state] ?? ''}${text}` };
    else missed.push(`${state} ${w.has}`);
  }
  console.log(`${t.key}: ${Object.keys(out[t.key]).length} with text; not found: ${missed.join(', ') || 'none'}`);
}
fs.writeFileSync(path.resolve(HERE, '../../lib/fretgone/brain/section-text.json'), `${JSON.stringify(out, null, 1)}\n`);
