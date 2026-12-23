import { BUYER_STATES, buyerRule } from '../buyer-assessment.mjs';

export default {
  topic: '卖房时的转售证明或欠费说明必须写什么，协会受不受它约束，买方对没写的金额担不担责',
  checked: '2026-12-23',
  // 有：条文写了买方不担超出证明书的欠款，或欠费说明约束协会，或（加州、伊利诺伊、路易斯安那、田纳西）只规定要披露什么；没有：读过条文，买方只有连带责任或没提。规则和信里的句子在 buyer-assessment.mjs。
  // 只有公寓法有的州，独栋小区不引；过户后才通过的摊派，这些条文都管不到。
  citations: ['§100.475(3)(b)', '§11-135(d)', '§116.4109', '§1604-108(c)', '§207.003(b)', '§207.005(a)', '§27-31-220', '§32-25-5-2', '§33-1256', '§33-1807', '§339-z', '§34-36.1-4.09(c)', '§34.08.590(c)', '§3407(c)', '§35-8A-409(c)', '§356-B:46', '§356-B:58', '§36B-4-109(c)', '§38-33.3-316(8)', '§381.9193(8)', '§4-109(c)', '§42-1903.13(h)', '§42-1904.11', '§421J-10.5(a)', '§44-3-109(d)', '§44-3-225(d)', '§448.4-109', '§45125', '§4525(a)', '§45:22A-44.1(d)', '§46:8B-21(d)', '§47-16-12', '§47-270(c)', '§47-7D-9', '§47C-3-118(b)', '§47F-3-118(b)', '§499B.19', '§514B-146(f)', '§515B.4-107(e)', '§525', '§5407(c)', '§55-1528(1)', '§55.1-2310', '§55.1-2313', '§559.211', '§57-8-25', '§57-8a-311(2)', '§58-3124', '§58-3711', '§6(d)', '§6315(g)', '§64.34.425(3)', '§64.90.640(3)', '§66-27-502', '§70-23-611', '§703.165(4)', '§718.116(8)(c)', '§720.30851(3)', '§76-884(c)', '§81-409(d)', '§82.157(a)', '§82.157(e)', '§923', '§94.712', '§9:1124.107'],
  where: {
    ...Object.fromEntries(BUYER_STATES.map((state) => {
      const [hoa, condo] = [buyerRule(state, false), buyerRule(state, true)];
      const has = hoa === condo ? hoa.cite : [hoa && `独栋小区 ${hoa.cite}`, condo && `公寓 ${condo.cite}`].filter(Boolean).join('；');
      return [state, { has, section: (hoa || condo).cite.match(/(?:§|ILCS )([^\s]+)/)[1], url: (hoa || condo).url, read: '2026-12-23 人读过原文' }];
    })),
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
    'Ohio': { none: true, url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311' },
    'Puerto Rico': { none: true, url: 'https://www.lexjuris.com/lexlex/leyes2020/lexl2020129.htm' },
  },
};
