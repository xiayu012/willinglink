import { AMENDMENT_STATES, amendmentLaw } from '../amendment-recorded.mjs';

export default {
  topic: '修改章程（declaration、master deed）要登记才生效',
  checked: '2026-12-23',
  // 依据：法条库（56 辖区共管法与小区法全文）搜“修改＋登记＋生效或有效”，搜到的逐条读原句；其余是读到的条文里没有“不登记就不生效”这句话。
  // 有：写在 amendment-recorded.mjs，信照着引。没有的里，只写了“应当登记”而没写后果的也算没有（why 里写明）。起因：r/HOA 1dxv3mp（亚利桑那）。
  citations: ['§100.135(2)', '§11-103(c)', '§116.2117(3)', '§1602-117(c)', '§2-117(c)', '§32-25-8-3(b)', '§3219(c)', '§33-1227', '§339-s(1)', '§34-36-12(a)', '§34.08.250(c)', '§35-8A-217(c)', '§356-B:34', '§36B-2-117(c)', '§38-33.3-217(3)', '§44-3-226', '§44-3-93', '§448.2-117', '§46:8B-9(j)', '§47-236(c)', '§47-7B-17', '§47C-2-117(c)', '§47F-2-117(c)', '§515B.2-118(c)', '§5219(c)', '§5312.05', '§55-1506', '§55.1-1829', '§55.1-1934', '§57-8-12(1)', '§58-3115(a)', '§64.90.285(3)', '§66-27-317(c)', '§718.110(3)', '§720.306(1)(e)', '§76-854(c)', '§81-217(c)'],
  where: {
    ...Object.fromEntries(AMENDMENT_STATES.map((state) => {
      const [hoa, condo] = [amendmentLaw(state), amendmentLaw(state, true)];
      const law = /** @type {{ cite: string, url: string }} */ (condo ?? hoa);
      return [state, { has: hoa && condo && hoa.cite !== condo.cite ? `公寓 ${condo.cite}；独栋小区 ${hoa.cite}` : `${law.cite}${hoa ? '' : '（只管公寓）'}${condo ? '' : '（只管独栋小区）'}`, url: law.url, read: '2026-12-23 读过原句' }];
    })),
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13', why: '只读到须全体同意，没有不登记就不生效的话' },
    'California': { none: true, url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act', why: 'Civ. Code 4270(a) 把登记列为生效的条件之一，但下面还有别的核准和证明步骤，这封信没写它' },
    'District of Columbia': { none: true, url: 'https://code.dccouncil.gov/us/dc/council/code/sections/29-305.70', why: '42-1902.27 只读到三分之二表决和一年内起诉，没读到不登记就不生效' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'Hawaii': { none: true, url: 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b', why: '514B-108 写的是细则（bylaws）的修改不登记无效，章程那一条没读到同样的话' },
    'Iowa': { none: true, url: 'https://www.hopb.co/iowa-horizontal-property-act-condominiums-title-xii-chapter-499b' },
    'Kentucky': { none: true, url: 'https://www.hopb.co/kentucky-horizontal-property-law' },
    'Louisiana': { none: true, url: 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141', why: '9:1141.50 写的是并入新土地的修改登记后生效，不是一般修改' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a', why: '183A 只在改变共有比例时写了要登记' },
    'Michigan': { none: true, url: 'https://www.hopb.co/michigan-condominium-act-59-of-1978', why: '559.191 只读到标题（修改须登记并给每户一份），没有读到不登记的后果，不引' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23', why: '70-23-307 写的是细则的修改要 75% 同意并登记才生效，章程没有同样的话' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'Northern Mariana Islands': { none: true, url: 'https://cnmilaw.gov/commonwealth-code' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-real-estate-development-act', why: '60 编的公寓法没有读到这一句；法条库里那一段混进了西弗吉尼亚的条文，不算' },
    'Puerto Rico': { none: true, url: 'https://www.lexjuris.com/lexlex/leyes2020/lexl2020129.htm', why: '登记影响的是对第三人的效力，不是对业主是否生效' },
    'South Carolina': { none: true, url: 'https://www.scstatehouse.gov/code/t27c031.php', why: '27-30-130 要求小区文件登记才能执行，已在 rules-recorded.mjs；公寓法没读到这一句' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'Texas': { none: true, url: 'https://www.hopb.co/texas-condominium-act-title-7-chapter-81', why: '202.006 管的是所有小区文件不登记就无效，已在 rules-recorded.mjs；公寓法第 82 章的修改条款没读到原句' },
    'U.S. Virgin Islands': { blocked: '只找到 Justia（人机验证），官方站没有可读条文', url: 'https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', tried: ['https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-23/531/', 'https://codes.findlaw.com/vi/'] },
    'Wisconsin': { none: true, url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf', why: '703.09 读到修改的办法，没读到不登记就不生效的原句' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
  },
};
