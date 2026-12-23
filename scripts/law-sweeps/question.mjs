// 对账问法（audit.mjs 用）。2026-12-21 考题抓到：问虚构的 Atlantis 它答 YES 并引佛州法条——找不到本辖区就拿别州凑数，所以明说只看本辖区自己的法。
// look：该翻哪几部法，默认是协会的三部；租赁法一类的主题在 topics.json 里写 look（2026-12-23）。不写 look 的主题问句一字不变，存着的旧答案照用。
//改了这句话 = 问题变了，scripts/paid-batch.mjs 会自动重考考题、重问所有辖区（先过考题才许全量）。
export function auditQuestion(name, ask, look = 'condominium act, the HOA or planned community act, and the nonprofit corporation act') {
  const nm = name === 'U.S. Virgin Islands' ? 'Virgin Islands (U.S.)' : name;
  return 'Does ' + nm + ' have a statute providing ' + ask + '? Answer only about ' + nm + "'s own code; a statute of any other state or territory does not count. If " + nm + ' is not a U.S. state, district or territory, or you cannot find its code, answer NO. Look in the ' + look + '. Answer YES only if a statute itself states this specific thing; a general or related statute on the same broad subject (for example one that only says a lien may be foreclosed like a mortgage, or that only gives members a right to inspect) does NOT count. First word of your answer must be YES or NO. If YES give the exact section number(s) and the URL(s) of pages showing the full text of those sections (prefer official legislature sites; not justia). If you are not sure, answer NO.';
}
