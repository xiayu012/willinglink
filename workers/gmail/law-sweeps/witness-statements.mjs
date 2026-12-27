import { STATEMENT_RULES, NOTARY_SOURCES } from '../statement-rules.mjs';

export default {
  topic: '证人（邻居）陈述能不能不经公证、写伪证声明就作数',
  checked: '2026-12-27',
  // 有：条文让普通人用一句伪证声明代替宣誓或公证。没有：只对境外的人、只限律师或电子递交等（详见 statement-rules.mjs 开头），或读到的页面里没有一般规定。
  // 这里的“没有”只表示页面不印免公证的声明句（没查到，或如 NY、OR、VT 暂不印），不是查实了那里需要公证；公证过的陈述哪里都收，所以这里记错了最多让人多跑一趟公证，不会让陈述作废。
  citations: [...Object.values(STATEMENT_RULES).map((r) => r.cite.match(/§\s?[0-9A-Z][0-9A-Za-z.\-:]*(\([0-9a-z]+\))*/)?.[0]).filter(Boolean), '§ 3927', '§3927'],
  where: {
    ...Object.fromEntries(Object.entries(STATEMENT_RULES).map(([state, r]) => [state, { has: r.cite, quote: r.quote, url: r.url }])),
    ...Object.fromEntries(Object.entries(NOTARY_SOURCES).map(([state, url]) => [state, { none: true, url }])),
    'American Samoa': { blocked: '读得到的部分没有这类条文，整部法典没能读全', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://paclii.org/as/legis/consol_act/crap232', 'https://asbar.org/code-annotated/'] },
  },
};
