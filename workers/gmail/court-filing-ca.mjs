// 加州 58 个县高等法院的官网和网上递交入口（2026-12-22 逐个打开首页查的）。没写 efile 的，是首页上没找到入口，给官网。
// 河滨县（Riverside）官网拒绝程序访问，网址没能打开核对。
// 依据（读过原文）：Code of Civil Procedure 527.6(y)(1)：2027-01-01 起，收这类申请的法院必须允许申请和相关文件网上递交，
// 按收到的时间处理，并把盖好章的文件交还给网上递交的人；(i)(2)：同日起当事人和证人可以远程出庭，法院不得为此收费。
/** @type {Record<string, { home: string, efile?: string }>} */
export const CA_COURTS = {
  "Alameda": { home: "https://www.alameda.courts.ca.gov/", efile: "https://www.alameda.courts.ca.gov/online-services/e-filing" },
  "Amador": { home: "https://amador.courts.ca.gov/", efile: "https://amador.courts.ca.gov/online-services/online-electronic-case-filing-0" },
  "Alpine": { home: "https://www.alpine.courts.ca.gov/" },
  "Butte": { home: "https://www.butte.courts.ca.gov/", efile: "https://www.butte.courts.ca.gov/online-services/efiling-information" },
  "Calaveras": { home: "https://www.calaveras.courts.ca.gov/", efile: "https://www.calaveras.courts.ca.gov/online-services/efiling-information" },
  "Colusa": { home: "https://www.colusa.courts.ca.gov/", efile: "https://www.colusa.courts.ca.gov/online-services/e-filing" },
  "Del Norte": { home: "https://www.delnorte.courts.ca.gov/" },
  "Contra Costa": { home: "https://contracosta.courts.ca.gov/", efile: "https://contracosta.courts.ca.gov/online-services/court-e-filing-services" },
  "El Dorado": { home: "https://www.eldorado.courts.ca.gov/", efile: "https://www.eldorado.courts.ca.gov/online-services/efiling" },
  "Glenn": { home: "https://www.glenn.courts.ca.gov/", efile: "https://www.glenn.courts.ca.gov/online-services/efiling-information" },
  "Fresno": { home: "https://www.fresno.courts.ca.gov/", efile: "https://www.fresno.courts.ca.gov/online-services/efile-resources" },
  "Humboldt": { home: "https://www.humboldt.courts.ca.gov/" },
  "Imperial": { home: "https://www.imperial.courts.ca.gov/" },
  "Inyo": { home: "https://www.inyo.courts.ca.gov/", efile: "https://www.inyo.courts.ca.gov/online-services/efiling" },
  "Kern": { home: "https://www.kern.courts.ca.gov/", efile: "https://www.kern.courts.ca.gov/online-services/e-file-disclaimer" },
  "Kings": { home: "https://www.kings.courts.ca.gov/", efile: "https://www.kings.courts.ca.gov/online-services/online-case-filing" },
  "Lassen": { home: "https://www.lassen.courts.ca.gov/" },
  "Lake": { home: "https://lake.courts.ca.gov/", efile: "https://lake.courts.ca.gov/efiling" },
  "Madera": { home: "https://www.madera.courts.ca.gov/" },
  "Marin": { home: "https://www.marin.courts.ca.gov/", efile: "https://www.marin.courts.ca.gov/online-services/efiling" },
  "Mendocino": { home: "https://www.mendocino.courts.ca.gov/", efile: "https://www.mendocino.courts.ca.gov/forms-filing/e-filing" },
  "Mariposa": { home: "https://www.mariposa.courts.ca.gov/", efile: "https://www.mariposa.courts.ca.gov/online-services/efile" },
  "Merced": { home: "https://www.merced.courts.ca.gov/", efile: "https://www.merced.courts.ca.gov/online-services/e-filing" },
  "Los Angeles": { home: "https://www.lacourt.ca.gov/" },
  "Monterey": { home: "https://www.monterey.courts.ca.gov/", efile: "https://www.monterey.courts.ca.gov/online-services/electronic-filing-e-filing" },
  "Modoc": { home: "https://www.modoc.courts.ca.gov/" },
  "Mono": { home: "https://www.mono.courts.ca.gov/", efile: "https://www.mono.courts.ca.gov/forms-filing/electronic-filing-e-filing" },
  "Napa": { home: "https://www.napa.courts.ca.gov/", efile: "https://www.napa.courts.ca.gov/online-services/efile" },
  "Orange": { home: "https://www.occourts.org/", efile: "https://www.occourts.org/online-services/efiling" },
  "Nevada": { home: "https://www.nevada.courts.ca.gov/", efile: "https://www.nevada.courts.ca.gov/online-services/document-filing" },
  "Placer": { home: "https://www.placer.courts.ca.gov/", efile: "https://www.placer.courts.ca.gov/online-services/efiling" },
  "Plumas": { home: "https://plumas.courts.ca.gov/", efile: "https://plumas.courts.ca.gov/forms-filing/e-filing-fax-filing" },
  "Riverside": { home: "https://www.riverside.courts.ca.gov/" },
  "Sacramento": { home: "https://www.saccourt.ca.gov/", efile: "https://www.saccourt.ca.gov/online-services/e-filing" },
  "San Bernardino": { home: "https://sanbernardino.courts.ca.gov/", efile: "https://sanbernardino.courts.ca.gov/online-services/efiling" },
  "San Benito": { home: "https://www.sanbenito.courts.ca.gov/", efile: "https://www.sanbenito.courts.ca.gov/online-services/efiling" },
  "San Diego": { home: "https://www.sdcourt.ca.gov/", efile: "https://www.sdcourt.ca.gov/efiling" },
  "San Francisco": { home: "https://sf.courts.ca.gov/", efile: "https://sf.courts.ca.gov/online-services/e-filing" },
  "San Luis Obispo": { home: "https://www.slo.courts.ca.gov/", efile: "https://www.slo.courts.ca.gov/online-services/online-case-filing" },
  "San Joaquin": { home: "https://www.sjcourts.org/", efile: "https://appfile.sjcourts.org/" },
  "San Mateo": { home: "https://sanmateo.courts.ca.gov/", efile: "https://sanmateo.courts.ca.gov/online-services/e-filing" },
  "Santa Clara": { home: "https://santaclara.courts.ca.gov/", efile: "https://santaclara.courts.ca.gov/forms-filing/e-filing" },
  "Shasta": { home: "https://www.shasta.courts.ca.gov/" },
  "Santa Barbara": { home: "https://www.santabarbara.courts.ca.gov/", efile: "https://www.santabarbara.courts.ca.gov/online-services/e-filing" },
  "Santa Cruz": { home: "https://www.santacruz.courts.ca.gov/" },
  "Sierra": { home: "https://www.sierra.courts.ca.gov/" },
  "Siskiyou": { home: "https://www.siskiyou.courts.ca.gov/", efile: "https://www.siskiyou.courts.ca.gov/online-services/file-your-court-case-online" },
  "Solano": { home: "https://solano.courts.ca.gov/", efile: "https://solano.courts.ca.gov/online-services/electronic-filing-e-filing" },
  "Stanislaus": { home: "https://www.stanislaus.courts.ca.gov/", efile: "https://www.stanislaus.courts.ca.gov/forms-filing/e-filing" },
  "Sonoma": { home: "https://sonoma.courts.ca.gov/", efile: "https://sonoma.courts.ca.gov/online-services/e-filing" },
  "Sutter": { home: "https://www.sutter.courts.ca.gov/", efile: "https://www.sutter.courts.ca.gov/online-services/e-file" },
  "Tehama": { home: "https://www.tehama.courts.ca.gov/", efile: "https://www.tehama.courts.ca.gov/online-services/e-file-ca" },
  "Trinity": { home: "https://www.trinity.courts.ca.gov/" },
  "Tuolumne": { home: "https://www.tuolumne.courts.ca.gov/" },
  "Tulare": { home: "https://www.tulare.courts.ca.gov/", efile: "https://www.tulare.courts.ca.gov/online-services/efiling" },
  "Ventura": { home: "https://ventura.courts.ca.gov/", efile: "https://ventura.courts.ca.gov/online-services/efiling" },
  "Yolo": { home: "https://www.yolo.courts.ca.gov/", efile: "https://www.yolo.courts.ca.gov/online-services/efile-court-documents" },
  "Yuba": { home: "https://www.yuba.courts.ca.gov/", efile: "https://www.yuba.courts.ca.gov/online-services/e-filing-court-documents" },
};
export const ONLINE_FROM = '2027-01-01';
export const courtOf = (county) => CA_COURTS[String(county || '').trim().replace(/\s+county$/i, '')] || null;

/** 填好表之后的下一步：去哪递交、按什么顺序传。 */
export function filingStep(county, today) {
  const c = courtOf(county);
  if (!c) return null;
  const law = today >= ONLINE_FROM;
  return {
    href: c.efile || c.home,
    title: c.efile ? `File online with the ${county} court` : `Open the ${county} court website`,
    text: [
      law ? 'California law requires the court to accept this request online.' : 'From January 1, 2027, California law requires every court to accept this request online. Before that day some courts take it only on paper: if yours does, print the forms and take them to the clerk.',
      c.efile ? '' : 'We did not find an online filing page on this court\'s home page. Ask the clerk how to file a civil harassment request online.',
      'Upload CH-100 first as the main document, with any attachment pages behind it. Then add CH-109, CH-110 and CLETS-001. Mark CLETS-001 confidential if the site asks. Keep CH-200 for the person who hands over the papers.',
      'You sign in, sign and submit yourself. The court sends your papers back with a hearing date.',
    ].filter(Boolean).join(' '),
  };
}
