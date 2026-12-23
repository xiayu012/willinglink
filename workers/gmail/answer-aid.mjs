/* 免费法律援助（2026-12-23）。注释不用 // 开头：// 会收给网站 AI 读。
只收在机构自己网页上读到的号码；没读到号码的州只给全国的查找入口，不凭印象写。note 是那一页上写明的限制。 */
/** @type {Record<string, { name: string, phone?: string, url: string, note?: string, senior?: boolean }[]>} */
export const LEGAL_AID = {
  Alabama: [{ name: 'Legal Services Alabama', phone: '866-456-4995', url: 'https://legalservicesalabama.org' }],
  Alaska: [{ name: 'Alaska Legal Services Corporation', url: 'https://www.alsc-law.org' }],
  Arizona: [{ name: 'AZLawHelp', phone: '866-637-5341', url: 'https://www.azlawhelp.org' }],
  Arkansas: [{ name: 'Legal Aid of Arkansas', phone: '800-952-9243', url: 'https://arlegalaid.org', note: 'serves 31 of the 75 counties; ask who serves yours' }],
  Colorado: [{ name: 'Colorado Legal Services', phone: '303-837-1313', url: 'https://www.coloradolegalservices.org', note: 'low income, or age 60 and over' }],
  Connecticut: [{ name: 'CTLawHelp', url: 'https://ctlawhelp.org/en/legal-help' }],
  'District of Columbia': [{ name: 'Neighborhood Legal Services Program', phone: '202-832-6577', url: 'https://www.nlsp.org' }],
  Florida: [{ name: 'Florida Senior Legal Helpline', senior: true, phone: '888-895-7873', url: 'https://bals.org/senior-legal-helpline', note: 'for older Floridians; under that age, ask it or the finder below for the office in your county' }],
  Georgia: [{ name: 'Georgia Legal Services Program', phone: '833-457-7529', url: 'https://www.glsp.org' }],
  Hawaii: [{ name: 'Legal Aid Society of Hawaii', phone: '808-536-4302 (Oahu) or 800-499-4302 (neighbor islands)', url: 'https://www.legalaidhawaii.org' }],
  Idaho: [{ name: 'Idaho Legal Aid advice line', phone: '208-746-7541', url: 'https://www.idaholegalaid.org' }],
  Indiana: [{ name: 'Indiana Legal Services', phone: '317-631-9410', url: 'https://www.indianalegalservices.org', note: 'apply on the website; this is the office number' }],
  Iowa: [{ name: 'Iowa Legal Aid', phone: '800-532-1503', url: 'https://www.iowalegalaid.org' }],
  Kansas: [{ name: 'Kansas Legal Services', phone: '316-267-3975', url: 'https://www.kansaslegalservices.org' }],
  Maine: [{ name: 'Pine Tree Legal Assistance', url: 'https://www.ptla.org' }],
  Maryland: [{ name: 'Maryland Legal Aid', phone: '410-951-7750', url: 'https://www.mdlab.org' }, { name: 'Maryland Courts Help Centers', phone: '410-260-1392', url: 'https://www.mdlab.org', note: 'free limited legal help by phone' }],
  'New Hampshire': [{ name: '603 Legal Aid', phone: '603-224-3333', url: 'https://www.603legalaid.org' }],
  'New Jersey': [{ name: 'LSNJLAW statewide hotline', phone: '888-576-5529', url: 'https://www.lsnjlaw.org' }],
  'New Mexico': [{ name: 'New Mexico Legal Aid', phone: '833-545-4357', url: 'https://newmexicolegalaid.org' }],
  'North Carolina': [{ name: 'Legal Aid of North Carolina', url: 'https://legalaidnc.org', note: 'apply on the website' }],
  Ohio: [{ name: 'Ohio Legal Help', url: 'https://www.ohiolegalhelp.org', note: 'find your local office on the website' }],
  Oklahoma: [{ name: 'Legal Aid Services of Oklahoma', phone: '888-534-5243', url: 'https://www.legalaidok.org' }],
  'Rhode Island': [{ name: 'Rhode Island Legal Services', phone: '401-274-2652 or 800-662-5034', url: 'https://www.rils.org' }],
  'South Carolina': [{ name: 'South Carolina Legal Services', url: 'https://sclegal.org', note: 'apply on the website' }],
  Tennessee: [{ name: 'HELP4TN senior helpline', senior: true, phone: '844-435-7486', url: 'https://www.help4tn.org', note: 'age 60 and over; the website covers everyone' }],
  Utah: [{ name: 'Utah Legal Services', url: 'https://www.utahlegalservices.org', note: 'apply on the website' }],
  Virginia: [{ name: 'Virginia Law Help', url: 'https://www.virginialawhelp.org/' }],
  Washington: [{ name: 'CLEAR, Northwest Justice Project', phone: '888-201-1014, or 888-387-7111 at age 60 and over', url: 'https://nwjustice.org/clear-hotline' }],
};
export const FIND_AID = { name: 'Find the free legal aid office for your address', url: 'https://www.lsc.gov/grants/our-grantees' };
export const aidFor = (state) => LEGAL_AID[state] || [];
