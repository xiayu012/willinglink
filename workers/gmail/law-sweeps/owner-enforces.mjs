import { ENFORCE_STATES, enforceLaw } from '../owner-enforces.mjs';

export default {
  topic: '协会不管时，业主自己可以要求不守章程的邻居遵守',
  checked: '2026-12-23',
  // 依据：法条库里搜“受影响的业主可以起诉”的各种写法，搜到的逐条读原句；没搜到的州按章节名再找一遍。起因：r/HOA 1b4g6x6（佛州）。
  // 没有条文不等于业主不能起诉：登记过的约束，多数州的普通法也让受益的业主去执行。这里只记有没有能引的条文。
  citations: ['§100.545', '§116.4117(2)', '§1604-116', '§27-31-170', '§32-25-9-1(b)', '§339-j', '§34.08.670', '§3412', '§35-8A-414', '§356-B:15', '§36B-4-117', '§4-117(a)', '§42-1902.09(a)', '§44-3-223', '§44-3-76', '§448.4-117', '§45107', '§46:8B-16(b)', '§47-04.1-08', '§47-278(a)', '§47-7D-17', '§47C-4-117', '§508', '§514B-112', '§515B.4-116(a)', '§5311.19', '§5312.13', '§5412', '§55.1-1828', '§55.1-1915', '§559.215(1)', '§57-8-8', '§58-3107', '§5975(a)', '§64.34.455', '§66-27-211', '§70-23-506', '§718.303(1)', '§720.305(1)', '§76-891.01', '§81-417(a)', '§89-9-17', '§9:1124.115'],
  where: {
    ...Object.fromEntries(ENFORCE_STATES.map((state) => {
      const [hoa, condo] = [enforceLaw(state), enforceLaw(state, true)];
      const law = /** @type {{ cite: string, url: string }} */ (condo ?? hoa);
      return [state, { has: hoa && condo && hoa.cite !== condo.cite ? `公寓 ${condo.cite}；独栋小区 ${hoa.cite}` : `${law.cite}${hoa ? '' : '（只管公寓）'}`, url: law.url, read: '2026-12-23 读过原句' }];
    })),
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arizona': { none: true, url: 'https://www.hopb.co/arizona-condominium-act-33-1201', why: '公寓法和小区法里没有读到业主可以告另一户业主的条文' },
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13', why: '公寓法里没有读到' },
    'Colorado': { none: true, url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3', why: '38-33.3-123(1)(c) 写的是业主可以要回因别人不守规矩而花的钱，前提是有这种情况，不是一条单独的起诉权，不引' },
    'Idaho': { none: true, url: 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15', why: '只读到管理方可以起诉' },
    'Illinois': { none: true, url: 'https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160', why: '读到的业主起诉权只针对开发商和董事会' },
    'Iowa': { none: true, url: 'https://www.hopb.co/iowa-horizontal-property-act-condominiums-title-xii-chapter-499b', why: '公寓法里没有读到' },
    'Kentucky': { none: true, url: 'https://www.hopb.co/kentucky-horizontal-property-law', why: '381.798 只要求业主遵守，没有写谁可以起诉' },
    'Maryland': { none: true, url: 'https://www.hopb.co/maryland-condominium-act-title-11', why: '11-113 的原句在法条库和网页上都没读全，不引' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a', why: '183A 只要求业主遵守，没有写谁可以起诉' },
    'Northern Mariana Islands': { none: true, url: 'https://cnmilaw.gov/commonwealth-code', why: '3-86 号公法里没有读到' },
    'Puerto Rico': { none: true, url: 'https://www.lexjuris.com/lexlex/leyes2020/lexl2020129.htm', why: '2020 年 129 号法第 39 条写了受影响的业主或住户可以起诉，但这份是英译本，官方文本是西班牙文，先不引' },
    'Rhode Island': { none: true, url: 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.16.htm', why: '只在 1963 年的旧公寓法里读到（34-36-8），多数公寓归后来的 34-36.1 章管，那一章没读到' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true', why: '公寓法里没有读到' },
    'Texas': { none: true, url: 'https://www.hopb.co/texas-condominium-act-title-7-chapter-81', why: '只读到协会的执行权（202.004）' },
    'U.S. Virgin Islands': { blocked: '只找到 Justia（人机验证），官方站没有可读条文', url: 'https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', tried: ['https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-23/531/', 'https://codes.findlaw.com/vi/'] },
    'Wisconsin': { none: true, url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf', why: '703.24 只读到 1997 年的旧文本，现行文本读不到原句，不引' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf', why: '没有读到' },
  },
};
