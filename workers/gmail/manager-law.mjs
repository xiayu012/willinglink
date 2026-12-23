/* 换管理公司时两条现成的规矩（2026-12-23，r/HOA 1kgy1yi：内华达新公寓，业主刚接手董事会，还在用开发商当初找的管理公司，想换又怕旧公司不交东西）。
 * 一、开发商管着董事会时签的管理合同，业主选出的董事会可以提前结束，不付违约金；二、旧公司几天内必须把记录交还。
 * 56 个辖区查过，结论在 law-sweeps/manager-change.mjs；这里只收读到条文的。
 * hoa、condo 分开；没有的那一种不写。要全体业主投票才能取消的、或只管开发商自家公司的，不写进通知信，只在页面上提醒。
 * 内华达 2025 年的 SB 121（解约前 40 天通知业主）被州长否决，没有生效，不引。 */

/** @typedef {{ law: string, days: number, window?: string }} End */
const both = (/** @type {End} */ x) => ({ hoa: x, condo: x });
/** @type {Record<string, { hoa?: End, condo?: End }>} */
const END = {
  Alabama: { condo: { law: 'Ala. Code §35-8A-305', days: 90, window: 'during the current term of the agreement' } },
  Alaska: both({ law: 'AS §34.08.360', days: 90 }),
  Colorado: both({ law: 'C.R.S. §38-33.3-305', days: 90 }),
  Connecticut: both({ law: 'Conn. Gen. Stat. §47-247', days: 90 }),
  Delaware: both({ law: '25 Del. C. §81-305', days: 90 }),
  'District of Columbia': { condo: { law: 'D.C. Code §42-1903.02(b)', days: 90 } },
  Hawaii: { condo: { law: 'HRS §514B-135', days: 90, window: 'within 180 days after the owner-elected board takes office' } },
  Louisiana: { hoa: { law: 'La. R.S. §9:1141.24', days: 90, window: 'during the first two years after the owner-elected board takes office' } },
  Maine: { condo: { law: '33 M.R.S. §1603-105', days: 90 } },
  Minnesota: both({ law: 'Minn. Stat. §515B.3-105, or §515B.3-1051 for a community created on or after August 1, 2010,', days: 90, window: 'within two years after the developer\'s control ends' }),
  Missouri: { condo: { law: 'RSMo §448.3-105', days: 90 } },
  Nebraska: { condo: { law: 'Neb. Rev. Stat. §76-863', days: 180 } },
  Nevada: both({ law: 'NRS §116.3105', days: 90, window: 'within two years after the owner-elected board takes office' }),
  'New Mexico': { condo: { law: 'NMSA §47-7C-5', days: 90 } },
  'North Carolina': { condo: { law: 'N.C.G.S. §47C-3-105', days: 90 } },
  Oregon: { hoa: { law: 'ORS §94.700', days: 30, window: 'no later than 60 days after the turnover meeting' }, condo: { law: 'ORS §100.485', days: 30, window: 'no later than 60 days after the turnover meeting' } },
  Pennsylvania: { hoa: { law: '68 Pa.C.S. §5305', days: 90 }, condo: { law: '68 Pa.C.S. §3305', days: 90 } },
  'Rhode Island': { condo: { law: 'R.I. Gen. Laws §34-36.1-3.05', days: 90 } },
  Vermont: both({ law: '27A V.S.A. §3-105', days: 90, window: 'within two years after the owner-elected board takes office' }),
  Virginia: { condo: { law: 'Va. Code §55.1-1943(C)', days: 90, window: 'no later than 60 days after the developer\'s control ends' } },
  Washington: both({ law: 'RCW §64.90.430', days: 90, window: 'within two years after the transition meeting' }),
  'West Virginia': both({ law: 'W. Va. Code §36B-3-105', days: 90 }),
  Wisconsin: { condo: { law: 'Wis. Stat. §703.35', days: 90 } },
};

/** 要业主投票，或到时自动失效，或只管开发商自家公司的：页面上说清楚，不替董事会写成通知。 @type {Record<string, { hoa?: string, condo?: string }>} */
const END_NOTE = {
  Arizona: { condo: 'Arizona (§33-1245) requires a management contract signed before the owners elected the board to say that the association may end it without penalty. Look for that sentence in yours.' },
  Florida: { condo: 'In Florida (§718.302(1)) owners can cancel a management contract signed under the developer, but it takes the agreement of owners holding at least 75 percent of the votes, not counting the developer\'s. Ask every owner before you send a notice under that law.' },
  Georgia: { condo: 'In Georgia (§44-3-101(d)) a majority of the owners\' votes can cancel a management contract signed under the developer, in the 12 months after its control ends. That takes a vote of the owners, not only the board.' },
  Illinois: { condo: 'In Illinois (765 ILCS 605/18.2(e)) owners can cancel a developer-era contract that runs more than two years past the first owners\' election, by majority vote at a special meeting within 180 days of that election. The board must tell every owner about this right at least 60 days before the 180 days run out.' },
  Louisiana: { condo: 'In a Louisiana condominium (§9:1123.105) a majority of the owners, not counting the developer, can cancel a management contract signed under the developer, within one year after owners take control. That takes a vote of the owners.' },
  Maryland: { condo: 'In a Maryland condominium (§11-133) a majority vote of the council of unit owners can end a management contract signed under the developer, within three years after owners hold a majority, on 30 days\' written notice. That takes a vote of the owners.' },
  Michigan: { condo: 'In Michigan (§559.155) the board can void a management contract with the developer or a company tied to the developer, up to 90 days after the transitional control date. It does not cover an independent company.' },
  'New Hampshire': { condo: 'In New Hampshire (§356-B:36) a management contract signed under the developer does not bind the association after its control ends, unless a majority of the owners\' votes ratified it.' },
  Ohio: { condo: 'In Ohio (§5311.25(D)) a management contract signed under the developer binds the association for no more than 90 days after owners take control, unless a majority of the owners voted to renew it.' },
  Tennessee: { condo: 'In Tennessee (§66-27-405) the association can end a developer-era contract without penalty on 90 days\' notice when it was made with the developer or a company tied to it. It does not clearly cover an independent company.' },
  Texas: { condo: 'In Texas (§82.105) the association can end a developer-era contract without penalty on 90 days\' notice, within a year after the owner-elected board takes office, but only when it was made with the developer or a company tied to it.' },
  Utah: { condo: 'In Utah (§57-8-16.5(2)) a management contract signed under the developer does not bind the association after its control ends, unless a majority of the owners renewed and ratified it.' },
};

/** 不管谁签的，都能按这么多天通知结束的。 */
const ANY = {
  Massachusetts: { condo: 'Under M.G.L. c. 183A, §10(e), the association cannot be required to give more than ninety days\' notice to end a management agreement without cause.' },
  Virginia: {
    hoa: 'If the agreement renews automatically, Va. Code §55.1-1837 lets the association end it at any time, without cause and without penalty, on at least 60 days\' written notice.',
    condo: 'If the agreement renews automatically, Va. Code §55.1-1940.1 lets the association end it at any time, without cause and without penalty, on at least 60 days\' written notice.',
  },
};

/** 旧公司交还记录的期限。 */
const same = (/** @type {string} */ x) => ({ hoa: x, condo: x });
const RETURN = {
  Alaska: same('AS §34.08.490 requires a manager to return all association records within five days after the contract ends. If it does not, the association may sue for their return and for damages.'),
  Colorado: same('C.R.S. §38-33.3-317(9) requires a former management company to deliver the association\'s property, records and money within 45 days after the agreement ends, at no charge to the association. Unless the parties agreed otherwise in writing, a late company owes $250 for each business day.'),
  Florida: same('Fla. Stat. §468.4334(4) requires a manager or management firm to return all of the association\'s official records within 20 business days after the contract ends or after a written request, whichever comes first. A late return can cost the firm $1,000 a day for up to 10 business days, and its license can be suspended.'),
  Illinois: same('Unless the agreement says otherwise, 68 Ill. Adm. Code §1445.130(b)(10) requires a manager to hand over the accounts, funds, ledgers and reconciliations within 10 days after the association\'s written request.'),
  Nevada: same('NRS §116A.620(6) requires a manager to transfer all of the association\'s books, records and papers within 30 days after the agreement ends, regardless of any unpaid fees or charges.'),
  'New Hampshire': { condo: 'RSA §356-B:40-b requires a managing agent to return all association records within 30 days after the request, whatever the management contract says. If the association has to sue, the judgment includes its reasonable legal fees and costs.' },
  'Puerto Rico': { condo: 'The Condominium Act (Act 129-2020) requires an outgoing managing agent to deliver all records, documents, keys and property when the board asks, and forbids withholding them.' },
  Virginia: same('18 VAC §48-50-190 requires a manager to provide complete records within 30 days after the contract ends, unless both sides agreed otherwise in writing, and Va. Code §54.1-2353 requires it to release the association\'s funds and return its records within a reasonable time, at no extra cost.'),
  Washington: same('If this community is governed by RCW chapter 64.90, §64.90.495(9) requires a managing agent to deliver electronic records within five business days, and written records within 10 business days, after its management ends.'),
};

const pick = (/** @type {any} */ table, /** @type {string} */ state, /** @type {boolean} */ condo) => (Object.hasOwn(table, state) ? table[state][condo ? 'condo' : 'hoa'] ?? null : null);

/** 不续约或解约通知里的法条段落；builder：开发商管着董事会时签的。 */
export function endLines(state = '', condo = false, builder = false) {
  const e = builder ? pick(END, state, condo) : null;
  if (e) return ['', `The agreement was signed before the owners elected this board. Under ${e.law} the association may end such an agreement without penalty, ${e.window ? `${e.window}, ` : ''}on at least ${e.days} days' notice. This letter is also that notice. If you believe the law does not cover this agreement, please tell us why in writing.`];
  const any = pick(ANY, state, condo);
  return any ? ['', any] : [];
}

/** 页面上的一句：这个州有没有提前结束的办法、要谁点头。 */
export function endNote(state = '', condo = false, builder = false) {
  if (!state) return builder ? 'Pick your state. In many states an owner-elected board can end a management contract the builder signed, without a penalty.' : null;
  const e = builder ? pick(END, state, condo) : null;
  if (e) return `Good news: ${e.law.replace(/,$/, '')} lets an owner-elected board end a management contract the builder signed, without penalty, ${e.window ? `${e.window}, ` : ''}on at least ${e.days} days' notice.${e.window ? ' Check that date first.' : ''}`;
  return (builder ? pick(END_NOTE, state, condo) : null) ?? pick(ANY, state, condo);
}

/** 交接清单后面的法条段落。 */
export function returnLines(state = '', condo = false) {
  const x = pick(RETURN, state, condo);
  return x ? ['', x] : [];
}
