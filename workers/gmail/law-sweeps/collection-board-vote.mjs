import { MEETING_STATES } from '../special-meeting-states.mjs';
import lateFees from './late-fees.mjs';

export default {
  topic: '把欠费账户交给律师或催收公司、或登记留置权之前，董事会必须先投票',
  checked: '2026-12-23',
  // 有：条文写明交催收、交律师或登记留置权须由董事会投票，不能由物业代为决定；起诉止赎前的投票在 foreclosure.mjs。
  // 没有：2026-12-23 用几种说法把法条库里全部辖区的原文搜过，没有搜到，没有逐条通读；网址是该州最近一次读过的条文。
  // 起因：读帖 16zcs2y，物业把 108 户交给律师，董事们说不知情。
  citations: ['§38-33.3-209.5', '§5673'],
  where: {
    ...Object.fromEntries(MEETING_STATES.map((s) => [s, { none: true, url: lateFees.where[s].url }])),
    'California': { has: 'Civ. Code §5673：登记留置权的决定只能由董事会在公开会议上以多数票作出，不得委托', url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act' },
    'Colorado': { has: '§38-33.3-209.5(1.7)(a)(II)：交催收或律师须董事会多数、记名入纪要的投票，物业不得自行转交', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
  },
};
