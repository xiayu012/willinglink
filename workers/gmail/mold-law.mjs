// 霉菌、潮湿算不算住房不合格：只收读到原句、并且管得到业主自己住的单元或整栋楼的地方（2026-12-23，起因帖 r/HOA 1qv0x2d：
// 南加州合作公寓端头户，霉菌一年多，董事会只叫他洗完澡开窗，不肯上门查）。56 个辖区的结论和来源在 law-sweeps.mjs。
// 名单以外的地方不写法、不给部门：有的只管出租房（科州、特区的霉菌专法、佛蒙特、北卡、马里兰、威斯康星、路易斯安那），有的只要求卖房时披露，有的没查到。
//   那些地方的城市自己可能有规定，我们没逐市查，页面上照实说。
// 点名程度不一样，says 只写条文说的那一层：
//   加州点名“可见霉菌”和“居室潮湿”，而且要到危及健康安全的程度，洗浴处的少量霉菌不算；麻州、罗德岛写的是屋里不许潮；
//   纽约、弗吉尼亚、特拉华、密歇根、康州只写屋顶排水或外墙不许让墙里返潮；新泽西写的是地下室和管道层；特区写的是内墙要干燥、不许有水渍。
// 这些规定管的是“业主”，单元内部的问题也可能算到他自己头上：页面上先讲清楚，对协会和他都公平。
/** office：当地哪种部门；state：由州（或特区）的部门直接收。only：管不到哪些房子。
 * @type {Record<string, { cite: string, says: string, office: string, only?: string, state?: import('./hazard-offices.mjs').Office }>} */
export const MOLD_LAW = {
  California: {
    cite: 'California Health and Safety Code 17920.3',
    says: 'It lists dampness of habitable rooms, and visible mold growth found by a health or code enforcement officer, among the conditions that can make a building substandard when they endanger health or safety. Minor mold on surfaces that normally get wet does not count.',
    office: 'code enforcement office',
  },
  Massachusetts: {
    cite: '105 CMR 410.500',
    says: 'It requires a residence to be free from excess moisture and the appearance of mold. The code covers condominiums, and counts an officer or trustee of the condominium association as an owner.',
    office: 'board of health',
  },
  'Rhode Island': {
    cite: 'R.I. Gen. Laws 45-24.3-10',
    says: 'It requires foundations, floors, walls, ceilings and roofs to be reasonably weathertight, watertight and damp free, including where the owner lives in the home.',
    office: 'code enforcement office',
  },
  'New York': {
    cite: 'section 304.7 of the Property Maintenance Code of New York State',
    says: 'It requires roof drainage good enough to prevent dampness in the walls or the interior.',
    office: 'code enforcement office',
    only: 'The state rule we found is about damp that comes from roof water.',
  },
  Virginia: {
    cite: 'section 304.7 of the Virginia Maintenance Code (13VAC5-63-520)',
    says: 'It requires roof drainage good enough to prevent dampness in the walls or the interior.',
    office: 'property maintenance office',
    only: 'The state rule we found is about damp that comes from roof water, and not every city or county enforces it. Ask first.',
  },
  Delaware: {
    cite: '31 Del. C. 4113',
    says: 'It requires exterior walls and roofs kept so that rain and dampness do not get into the walls or the interior.',
    office: 'code enforcement office',
    only: 'The state rule does not cover a single-family house that its owner lives in, unless it was rented or sold after July 17, 1990.',
  },
  Michigan: {
    cite: 'MCL 125.471',
    says: 'It requires the roof to be kept from leaking and rain water to be drained so as to avoid dampness in the walls and ceilings.',
    office: 'housing inspection office',
    only: 'The state law applies in places with 10,000 people or more. For one- and two-family homes it takes 100,000, unless the local council adopted it.',
  },
  Connecticut: {
    cite: 'Conn. Gen. Stat. 47a-51',
    says: 'It requires the roof to be kept from leaking and rain water to be drained so as to prevent dampness in the walls and ceilings.',
    office: 'health department',
    only: 'The state law covers buildings that are home to three or more families.',
  },
  'New Jersey': {
    cite: 'N.J.A.C. 5:10-8.1',
    says: 'It requires basements, cellars and crawl spaces to be free of moisture that comes in from outside, and kept from building up dampness.',
    office: '',
    only: 'The state rule covers buildings with three or more homes, condominiums included, and speaks of basements, cellars and crawl spaces. Some small sections with owner-occupied homes are exempt.',
    state: { name: 'New Jersey Bureau of Housing Inspection', url: 'https://nj.gov/dca/codes/offices/housinginspection.shtml', email: 'BHIInspections@dca.nj.gov', tel: '609-633-6227' },
  },
  'District of Columbia': {
    cite: "the District's housing code standards for interior surfaces",
    says: 'They require interior surfaces to be kept clean, dry and sanitary, and do not allow water damage.',
    office: '',
    state: { name: 'DC Department of Buildings', url: 'https://dob.dc.gov/node/1615486', email: 'dob@dc.gov', tel: '202-671-3500' },
  },
};
