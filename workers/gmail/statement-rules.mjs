// 邻居陈述书：哪个州的证人陈述可以不经公证，签名上面要写哪一句（jimmy 2026-12-27）。
// 依据逐条读过（网址在每一项里）。只列“普通人写的陈述可以用这句代替公证”的；下面情形一律不列，页面给公证栏：
// 只对身在美国境外的人（AL、AR、CT、DE ch.53A）、要法院规则另行授权（DE §3927）、只限律师（NE）、只限电子递交（NH、NC）、
// 公证人不在场才行（AK）、不能代替 affidavit（MI）、只说诉状（MO）、只说州要求报送的文件（WV、OH 报税）、
// 没读到一般规定（GA、KY、LA、ME、MS、OH、RI、SC、PR、美属萨摩亚）。公证过的陈述哪里都收，所以拿不准就给公证栏，也不对那个州作任何法律断言。
// cite 进 law-sweeps/witness-statements.mjs；form 是签名上面那句，quote 是那次读到的原句。
const PERJURY = 'I declare under penalty of perjury that the foregoing is true and correct.';
const under = (law) => `I declare under penalty of perjury under ${law} that the foregoing is true and correct.`;
const rule = (cite, url, form, quote = form) => ({ cite, url, form, quote });

export const STATEMENT_RULES = {
  Arizona: rule('Ariz. R. Civ. P. 80(c)', 'https://www.courtrules.net/arizona/arizona-civil-procedure/rule-80', PERJURY, 'under penalty of perjury that the foregoing is true and correct'),
  California: rule('Cal. Code Civ. Proc. § 2015.5', 'https://www.courtrules.net/california/california-code-civil-procedure/section-2015-5', under('the laws of the State of California')),
  Colorado: rule('C.R.S. § 13-27-106', 'https://colorado.public.law/statutes/crs_13-27-106', under('the law of Colorado')),
  'District of Columbia': rule('D.C. Super. Ct. Civ. R. 9-I(e)', 'https://www.courtrules.net/district_of_columbia/dc-civil-procedure/rule-9-i', PERJURY, 'under penalty of perjury that the foregoing is true and correct'),
  Florida: rule('Fla. Stat. § 92.525', 'https://flsenate.gov/Laws/Statutes/2025/92.525', 'Under penalties of perjury, I declare that I have read the foregoing statement and that the facts stated in it are true.', 'Under penalties of perjury, I declare that I have read the foregoing'),
  Guam: rule('6 GCA § 4308', 'https://guamcourts.gov/Small-Claims-Court/images/Declaration.pdf', under('the laws of Guam'), 'I DECLARE UNDER PENALTY OF PERJURY UNDER THE LAWS OF GUAM'),
  Hawaii: rule('Haw. R. Cir. Ct. 7(g)', 'https://www.courtrules.net/hawaii/hawaii-circuit-courts/rule-7', 'I, {name}, do declare under penalty of law that the foregoing is true and correct.', 'do declare under penalty of law that the foregoing is true and correct'),
  Idaho: rule('Idaho Code § 9-1406', 'https://codes.findlaw.com/id/title-9-evidence/id-st-sect-9-1406/', 'I declare under penalty of perjury pursuant to the law of the State of Idaho that the foregoing is true and correct.', 'under penalty of perjury pursuant to the law of the State of Idaho'),
  Illinois: rule('735 ILCS 5/1-109', 'https://www.ilga.gov/documents/legislation/ilcs/documents/073500050k1-109.htm', 'Under penalties as provided by law pursuant to Section 1-109 of the Code of Civil Procedure, the undersigned certifies that the statements set forth in this instrument are true and correct, except as to matters therein stated to be on information and belief and as to such matters the undersigned certifies as aforesaid that he verily believes the same to be true.', 'the undersigned certifies that the statements set forth in this instrument are true and correct'),
  Indiana: rule('Ind. Trial Rule 11', 'https://rules.incourts.gov/Content/trial/rule11/current.htm', 'I affirm, under the penalties for perjury, that the foregoing representations are true.', 'affirm, under the penalties for perjury, that the foregoing representation(s) is (are) true'),
  Iowa: rule('Iowa Code § 622.1', 'https://www.legis.iowa.gov/docs/code/622.1.pdf', 'I certify under penalty of perjury and pursuant to the laws of the state of Iowa that the preceding is true and correct.'),
  Kansas: rule('K.S.A. § 53-601', 'https://www.ksrevisor.gov/statutes/chapters/ch53/053_006_0001.html', under('the laws of the state of Kansas'), 'under penalty of perjury that the foregoing is true and correct'),
  Maryland: rule('Md. Rule 1-304', 'https://www.peoples-law.org/node/49194', 'I solemnly affirm under the penalties of perjury and upon personal knowledge that the contents of the foregoing paper are true.', 'I solemnly affirm under the penalties of perjury and upon personal knowledge'),
  Massachusetts: rule('Mass. Gen. Laws ch. 268, § 1A', 'https://malegislature.gov/Laws/GeneralLaws/PartIV/TitleI/Chapter268/Section1A', 'Signed under the penalties of perjury.', 'No written statement required by law shall be required to be verified by oath or affirmation before a magistrate'),
  Minnesota: rule('Minn. Stat. § 358.116', 'https://www.revisor.mn.gov/statutes/cite/358.116/pdf', 'I declare under penalty of perjury that everything I have stated in this document is true and correct.'),
  Montana: rule('Mont. Code Ann. § 1-6-105', 'https://law.justia.com/codes/montana/title-1/chapter-6/part-1/section-1-6-105', under('the laws of the state of Montana'), 'I declare under penalty of perjury that the foregoing is true and correct'),
  Nevada: rule('NRS § 53.045', 'https://www.leg.state.nv.us/nrs/NRS-053.html', under('the law of the State of Nevada')),
  'New Jersey': rule('N.J. Ct. R. 1:4-4(b)', 'https://www.njcourts.gov/sites/default/files/forms/12908_cert_service.pdf', 'I certify that the foregoing statements made by me are true. I am aware that if any of the foregoing statements made by me are willfully false, I am subject to punishment.', 'I certify that the foregoing statements made by me are true'),
  'New Mexico': rule('NMRA 1-011(B)', 'https://www.courtrules.net/new_mexico/new-mexico-civil-procedure/rule-1-011', 'I affirm under penalty of perjury under the laws of the State of New Mexico that the foregoing is true and correct.', 'a written affirmation under penalty of perjury under the laws of the State of New Mexico'),
  'New York': rule('N.Y. CPLR § 2106', 'https://www.nycourts.gov/LegacyPDFS/COURTS/nyc/directives/DRP/DRP225A.pdf', 'I affirm, under the penalties of perjury under the laws of New York, which may include a fine or imprisonment, that the foregoing is true, and I understand that this document may be filed in an action or proceeding in a court of law.', 'under the penalties of perjury under the laws of New York'),
  'North Dakota': rule('N.D. Cent. Code § 31-15-05', 'https://ndlegis.gov/cencode/t31c15.pdf', 'I declare, under penalty of perjury under the law of North Dakota, that the foregoing is true and correct.'),
  'Northern Mariana Islands': rule('7 CMC § 3305', 'https://cnmilaw.gov/docs/cmc_section/T7/3305.pdf', PERJURY),
  Oklahoma: rule('Okla. Stat. tit. 12, § 426', 'https://www.courtrules.net/oklahoma/oklahoma-civil-procedure/section-426', 'I state under penalty of perjury under the laws of Oklahoma that the foregoing is true and correct.'),
  Oregon: rule('ORCP 1 E', 'https://www.courtrules.net/oregon/oregon-civil-procedure/rule-1', 'I hereby declare that the above statement is true to the best of my knowledge and belief, and that I understand it is made for use as evidence in court and is subject to penalty for perjury.', 'I hereby declare that the above statement is true to the best of my knowledge and belief'),
  Pennsylvania: rule('18 Pa.C.S. § 4904', 'https://www.law.cornell.edu/regulations/pennsylvania/231-Pa-Code-r-76', 'I verify that the statements in this document are true and correct. I understand that false statements in it are subject to the penalties of 18 Pa.C.S. § 4904 relating to unsworn falsification to authorities.', '18 Pa.C.S. § 4904 relating to unsworn falsification to authorities'),
  'South Dakota': rule('S.D. Codified Laws § 18-7-4.1', 'https://sdlegislature.gov/api/Statutes/18-7-4.html?all=true', under('the law of South Dakota')),
  Tennessee: rule('Tenn. R. Civ. P. 72', 'https://ruledex.com/tennessee/tennessee-rules-of-civil-procedure/rule-72/rule-72-declarations-made-under-penalty-of-perjury/', PERJURY, 'under penalty of perjury that the foregoing is true and correct'),
  Texas: rule('Tex. Civ. Prac. & Rem. Code § 132.001', 'https://codes.findlaw.com/tx/civil-practice-and-remedies-code/civ-prac-rem-sect-132-001/', PERJURY),
  'U.S. Virgin Islands': rule('V.I. R. Civ. P. 84', 'https://www.courtrules.net/us_virgin_islands/virgin-islands-civil-procedure/rule-84', under('the laws of the United States Virgin Islands'), 'under penalty of perjury that the foregoing is true and correct'),
  Utah: rule('Utah Code § 78B-18a-106', 'https://le.utah.gov/xcode/Title78B/Chapter18A/C78B-18a_2018050820180508.pdf', 'I declare under criminal penalty under the law of Utah that the foregoing is true and correct.'),
  Vermont: rule('V.R.C.P. 43(h)', 'https://www.courtrules.net/vermont/changes/2025-02-03-declarations-in-place-of-affidavits', 'I declare that the above statement is true and accurate to the best of my knowledge and belief. I understand that if the above statement is false, I will be subject to the penalty of perjury or other sanctions in the discretion of the court.', 'I declare that the above statement is true and accurate to the best of my knowledge and belief'),
  Virginia: rule('Va. Code § 8.01-4.3', 'https://law.lis.virginia.gov/vacode/8.01-4.3', PERJURY, 'under penalty of perjury that the foregoing is true and correct'),
  Washington: rule('RCW 5.50.050', 'https://app.leg.wa.gov/rcw/default.aspx?cite=5.50&full=true', under('the law of Washington')),
  Wisconsin: rule('Wis. Stat. § 887.015', 'https://docs.legis.wisconsin.gov/statutes/statutes/887/015/4', 'I declare under penalty of false swearing under the law of Wisconsin that the foregoing is true and correct.'),
  Wyoming: rule('Wyo. Stat. § 1-2-104', 'https://codes.findlaw.com/wy/title-1-code-of-civil-procedure/wy-st-sect-1-2-104/', 'I certify under penalty of false swearing that the foregoing is true and correct.', 'I certify under penalty of false swearing that the foregoing is true'),
};

/** 没有上面那种规定的州给公证栏，这是依据（读过的页面）。 */
export const NOTARY_SOURCES = {
  Alabama: 'https://law.justia.com/codes/alabama/2014/title-12/chapter-21/section-12-21-85/',
  Alaska: 'https://touchngo.com/lglcntr/akstats/Statutes/Title09/Chapter63/Section020.htm',
  Arkansas: 'https://codes.findlaw.com/ar/title-16-practice-procedure-and-courts/ar-code-sect-16-2-206/',
  Connecticut: 'https://cga.ct.gov/current/PUB/chap_008b.htm',
  Delaware: 'https://codes.findlaw.com/de/title-10-courts-and-judicial-procedure/de-code-sect-10-3927/',
  Georgia: 'https://law.justia.com/codes/georgia/2020/title-9/chapter-10/article-5/section-9-10-113',
  Kentucky: 'https://apps.legislature.ky.gov/LAW/STATUTES/statute.aspx?id=52122',
  Louisiana: 'https://www.legis.la.gov/LEGIS/Law.aspx?d=112310',
  Maine: 'https://legislature.maine.gov/statutes/16/title16sec152.html',
  Michigan: 'https://www.courtrules.net/michigan/michigan-court-rules/rule-1-109',
  Mississippi: 'https://www.courtrules.net/mississippi/mississippi-civil-procedure/rule-11',
  Missouri: 'https://revisor.mo.gov/main/OneSection.aspx?section=509.030',
  Nebraska: 'https://nebraskalegislature.gov/laws/statutes.php?statute=49-1808',
  'New Hampshire': 'https://gc.nh.gov/rsa/html/I/21/21-52.htm',
  'North Carolina': 'https://ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_7A/GS_7A-98.html',
  Ohio: 'https://codes.ohio.gov/ohio-revised-code/section-5703.25',
  'Puerto Rico': 'https://rulesofcivilprocedure.com/pr/rule-36.5/',
  'Rhode Island': 'https://webserver.rilegislature.gov/Statutes/TITLE9/9-5/9-5-22.htm',
  'South Carolina': 'https://www.scstatehouse.gov/code/t26c001.php',
  'West Virginia': 'https://code.wvlegislature.gov/39-1-10a/',
};

const LINE = '______________________';
/**
 * 陈述正文下面那一块，一行一项。有规定的州：声明那句加签名；没有的：公证栏（在公证员面前签）。
 * 德州的格式还要本人的出生日期、地址和所在县。
 */
export function signBlock(state, name) {
  const r = STATEMENT_RULES[state];
  const who = name || LINE;
  const sign = [`Signature: ${LINE}`, `Printed name: ${who}`, `Date signed: ${LINE}`];
  if (!r) return { notary: true, lines: ['Do not sign yet. Take this page and a photo ID to a notary public and sign in front of them.', ...sign, `State of ${LINE}, county of ${LINE}`, `Subscribed and sworn to (or affirmed) before me on ${LINE} by ${who}.`, `Notary public: ${LINE}`, `Commission expires: ${LINE}   Seal:`] };
  const texas = state === 'Texas' ? [`My date of birth is ${LINE} and my address is ${LINE}${LINE}.`] : [];
  return { notary: false, lines: [...texas, r.form.replace('{name}', who), ...sign, state === 'Texas' ? `Signed in ${LINE} County, State of ${LINE}` : `City and state where signed: ${LINE}`] };
}
