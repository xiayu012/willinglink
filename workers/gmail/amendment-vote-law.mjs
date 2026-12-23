/* 董事会改章程（declaration）：要多少票；新的出租限制管不管得着已经是业主的人（2026-12-23，r/HOA 161ta2l，北卡 200 户）。
 * 56 个辖区查过，见 law-sweeps/amendment-share.mjs 和 law-sweeps/rental-amendment.mjs；这里只收读到原句的。
 * hoa 是独栋或联排小区，condo 是共管公寓；同一部法两样都管的两样都写。
 * n：百分比。min：小区文件只能要求更多。cap：文件写得再高也按这个算。都没有：文件写了就按文件。
 * 佐治亚 2027-01-01 起换新文，密歇根连抵押权人也要投票，伊利诺伊公寓按投票的人算，这三处算法不同，不收。得州公寓（第 82 章）手里没有原文，也不收。 */
/** @typedef {{ cite: string, n: number, min?: boolean, cap?: number }} Share */
const both = (/** @type {Share} */ s) => ({ hoa: s, condo: s });
const TWO = 200 / 3;
/** @type {Record<string, { hoa?: Share, condo?: Share }>} */
const SHARE = {
  Alabama: { condo: { cite: 'Ala. Code §35-8A-217(a)', n: TWO, min: true } },
  Alaska: both({ cite: 'Alaska Stat. §34.08.250(a)', n: 67, min: true }),
  Arizona: { condo: { cite: 'A.R.S. §33-1227(A)', n: 67, min: true } },
  California: both({ cite: 'Cal. Civ. Code §4270(b)', n: 50 }),
  Colorado: both({ cite: 'C.R.S. §38-33.3-217(1)(a)', n: 50, min: true, cap: 67 }),
  Connecticut: both({ cite: 'Conn. Gen. Stat. §47-236(a)', n: 67 }),
  Delaware: both({ cite: '25 Del. C. §81-217(a)', n: 67 }),
  'District of Columbia': { condo: { cite: 'D.C. Code §42-1902.27(b)', n: TWO, min: true } },
  Florida: { hoa: { cite: 'Fla. Stat. §720.306(1)(b)', n: TWO } },
  Kentucky: { hoa: { cite: 'KRS §381.791(1)', n: 80 } },
  Louisiana: { condo: { cite: 'La. R.S. §9:1122.119', n: 67 } },
  Maine: { condo: { cite: '33 M.R.S. §1602-117(a)', n: 67, min: true } },
  Maryland: { hoa: { cite: 'Md. Code, Real Prop. §11B-116(c)', n: 60, cap: 60 } },
  Minnesota: both({ cite: 'Minn. Stat. §515B.2-118(a)', n: 67, min: true }),
  Missouri: { condo: { cite: 'Mo. Rev. Stat. §448.2-117', n: 67, min: true } },
  Nebraska: { condo: { cite: 'Neb. Rev. Stat. §76-854(a)', n: 67, min: true, cap: 80 } },
  Nevada: both({ cite: 'NRS §116.2117(1)', n: 50 }),
  'New Mexico': { condo: { cite: 'NMSA §47-7B-17(A)', n: 67, min: true } },
  'North Carolina': { hoa: { cite: 'N.C.G.S. §47F-2-117(a)', n: 67, min: true }, condo: { cite: 'N.C.G.S. §47C-2-117(a)', n: 67, min: true } },
  Oregon: { hoa: { cite: 'ORS §94.590(1)(a)', n: 75, min: true } },
  Pennsylvania: { hoa: { cite: '68 Pa.C.S. §5219(a)(1)', n: 67 }, condo: { cite: '68 Pa.C.S. §3219(a)(1)', n: 67 } },
  Tennessee: { condo: { cite: 'Tenn. Code §66-27-317(a)', n: 67, min: true } },
  Texas: { hoa: { cite: 'Tex. Prop. Code §209.0041(h)', n: 67, cap: 67 } },
  Vermont: both({ cite: '27A V.S.A. §2-117(a)', n: 67 }),
  Virginia: { hoa: { cite: 'Va. Code §55.1-1829(D)', n: TWO } },
  Washington: both({ cite: 'RCW §64.90.285(1)', n: 67, cap: 90 }),
  'West Virginia': both({ cite: 'W. Va. Code §36B-2-117(a)', n: 67, min: true }),
};
const pick = (/** @type {any} */ map, /** @type {string} */ state, /** @type {boolean} */ condo) => (Object.hasOwn(map, state) ? map[state][condo ? 'condo' : 'hoa'] ?? null : null);
const say = (/** @type {number} */ n) => (n === 50 ? 'more than half' : Math.abs(n - TWO) < 0.01 ? 'at least two-thirds' : `at least ${n}%`);

/** 限制出租算“限制用途”，要八成票的三个州。 */
const EIGHTY = { Connecticut: '§47-236(f)', Delaware: '§81-217(f)', Vermont: '§2-117(j)' };

/** 要多少票。docs 是小区文件写的百分比，没填是 0。拿不准就返回 null，信里只说“文件要求的比例”。
 * @returns {{ n: number, words: string, cite: string, homes: number, other?: string } | null} */
export function amendmentShare({ state = '', condo = false, docs = 0, homes = 0, rental = false } = {}) {
  const law = /** @type {Share | null} */ (pick(SHARE, state, condo));
  let n = docs > 0 && docs <= 100 ? docs : law?.n ?? 0;
  if (!n) return null;
  if (law?.min && n < law.n) n = law.n;
  if (law?.cap && n > law.cap) n = law.cap;
  const count = (/** @type {number} */ x) => (homes ? (x === 50 ? Math.floor(homes / 2) + 1 : Math.ceil((homes * x) / 100 - 1e-6)) : 0);
  const base = { n, words: say(n), cite: law?.cite ?? '', homes: count(n) };
  if (!rental || !Object.hasOwn(EIGHTY, state) || n >= 80) return base;
  return { n: 80, words: say(80), cite: base.cite.replace(/§.*/, EIGHTY[/** @type {keyof typeof EIGHTY} */ (state)]), homes: count(80), other: base.words };
}

/** 出租限制管得到谁：letter 写进给业主的信，note 只给董事会看。shortOk：没有条文拦着禁短租一直管到现在就在做短租的人。
 * @typedef {{ letter?: string, note: string, shortOk?: boolean }} Reach */
const FL = 'A rental limit there reaches only owners who agree to it and people who buy later';
/** @type {Record<string, { hoa?: Reach, condo?: Reach }>} */
const REACH = {
  California: both2({ shortOk: true, letter: 'Under Cal. Civ. Code §4740(a), a ban on renting does not bind an owner who already owned the home when the ban took effect.', note: 'In California a rental cap may not go below 25 percent of the homes (Civ. Code §4741(b)). A ban on stays of 30 days or less is allowed (§4741(c)).' }),
  Connecticut: both2({ letter: 'Conn. Gen. Stat. §47-236(f) requires reasonable protection for a use that was allowed when the change was adopted.', note: 'In Connecticut a change that restricts how homes may be used needs 80 percent of the votes, and must protect uses allowed today.' }),
  Delaware: both2({ letter: '25 Del. C. §81-217(f) requires reasonable protection for a use that was allowed when the change was adopted.', note: 'In Delaware a change that restricts how homes may be used needs 80 percent of the votes, and must protect uses allowed today.' }),
  'District of Columbia': { condo: { letter: 'Under D.C. Code §42-1903.08(a)(14A), a limit on leasing does not reach a unit that is leased when the limit is adopted, until the owner moves in or the unit changes hands.', note: 'In the District, units leased today keep that right until the owner moves in or the unit changes hands.' } },
  Florida: {
    hoa: { shortOk: true, letter: 'Under Fla. Stat. §720.306(1)(h), a new limit on renting reaches only owners who agree to it and people who buy later. A limit on rentals shorter than six months, or on renting more than three times a year, reaches every owner.', note: `${FL}, except a limit on rentals shorter than six months or on renting more than three times a year (Fla. Stat. §720.306(1)(h)).` },
    condo: { letter: 'Under Fla. Stat. §718.110(13), a new limit on renting reaches only owners who agree to it and people who buy later.', note: `${FL} (Fla. Stat. §718.110(13)).` },
  },
  Idaho: { hoa: { letter: 'Under Idaho Code §55-3211, a new limit on renting reaches a home only if its owner agrees in writing.', note: 'In Idaho a new rental limit reaches a home only if its owner agrees in writing, short stays included (Idaho Code §55-3211). Plan on signatures home by home.' } },
  Louisiana: { hoa: { letter: 'Under La. R.S. §9:1141.14(C)(2), a change may not prohibit a use of a lot that began before the change was filed.', note: 'In Louisiana a change may not prohibit a use that began before it was filed. That can protect homes rented today.' } },
  Montana: both2({ letter: 'Under Mont. Code §70-17-901, an owner does not have to accept a tighter limit on the use of the property than the one that existed when they bought it, unless they agree in writing.', note: 'In Montana an owner keeps the uses allowed when they bought, unless they agree in writing. The owner has to ask for that.' }),
  Nevada: both2({ letter: 'Under NRS §116.2117(6), a change that prohibits or materially restricts the permitted uses of a home may not be enforced against someone who owned the home when it was recorded, for as long as they own it.', note: 'In Nevada a change that restricts permitted uses binds later buyers, not the people who own today (NRS §116.2117(6)).' }),
  Tennessee: { condo: { letter: 'Under Tenn. Code §66-27-317(d), a change may not prohibit the leasing of a unit unless every owner it affects agrees.', note: 'In a Tennessee condominium under the 2008 act, banning leasing needs the agreement of every owner it affects.' } },
  Utah: {
    hoa: { letter: 'Under Utah Code §57-8a-209(2)(b), an owner who already rents may keep renting until the owner moves in or the lot changes hands.', note: 'In Utah homes rented today may stay rented until the owner moves in or the lot changes hands. Military deployment, close family and a few other cases must also be exempt (Utah Code §57-8a-209(2)).' },
    condo: { letter: 'Under Utah Code §57-8-10.1(2)(b), an owner who already rents may keep renting until the owner moves in or the unit changes hands.', note: 'In Utah units rented today may stay rented until the owner moves in or the unit changes hands. Some owners must also be exempt (Utah Code §57-8-10.1(2)).' },
  },
  Vermont: both2({ letter: '27A V.S.A. §2-117(j) requires reasonable protection for a use that was allowed when the change was adopted.', note: 'In Vermont a change that restricts how homes may be used needs 80 percent of the votes, and must protect uses allowed today.' }),
};
function both2(/** @type {Reach} */ r) { return { hoa: r, condo: r }; }
/** 改“用途”要全体业主同意的州：出租算不算改用途，条文没说，只提醒董事会先问律师。 */
const ALL = { Alabama: 'condo', Alaska: 'both', Arizona: 'condo', Maine: 'condo', Missouri: 'condo', Nebraska: 'condo', 'New Mexico': 'condo', 'North Carolina': 'condo', 'West Virginia': 'both' };

/** @returns {Reach} */
export function rentalReach(/** @type {string} */ state, condo = false) {
  const r = pick(REACH, state, condo);
  if (r) return r;
  const all = Object.hasOwn(ALL, state) ? ALL[/** @type {keyof typeof ALL} */ (state)] : '';
  if (all === 'both' || (all === 'condo' && condo)) return { shortOk: true, note: `In ${state}, changing the uses a home is restricted to can need the consent of every owner. Ask your lawyer whether a rental limit is such a change before the ballot goes out.` };
  return { shortOk: true, note: 'We found no statute in your state that says whether a new rental limit reaches homes that are rented today. That is what owners argue about most, so write it into the text and have your lawyer check it.' };
}
