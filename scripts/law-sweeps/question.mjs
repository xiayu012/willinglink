// 对账问法（audit.mjs 和 budget.mjs 共用，估价时能算出哪些辖区的答案已缓存）。改了这句话 = 所有辖区缓存失效，会触发“先小样”。
import crypto from 'node:crypto';
export function auditQuestion(name, ask) {
  const nm = name === 'U.S. Virgin Islands' ? 'Virgin Islands (U.S.)' : name;
  return 'Does ' + nm + ' have a statute providing ' + ask + '? Look in the condominium act, the HOA or planned community act, and the nonprofit corporation act. Answer YES only if a statute itself states this specific thing; a general or related statute on the same broad subject (for example one that only says a lien may be foreclosed like a mortgage, or that only gives members a right to inspect) does NOT count. First word of your answer must be YES or NO. If YES give the exact section number(s) and the URL(s) of pages showing the full text of those sections (prefer official legislature sites; not justia). If you are not sure, answer NO.';
}
export const cacheKey = (q) => crypto.createHash('sha256').update(q).digest('hex').slice(0, 24);
export const askHash = (ask) => crypto.createHash('sha256').update(ask).digest('hex').slice(0, 10);
