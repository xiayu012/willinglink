/* 董事会执行规矩时不许任意（2026-12-23，r/fuckHOA wynsao，堪萨斯：有人一投诉就发通知，从不核实，要听证说“没必要”，再问又说过了十天）。
 * 堪萨斯没有“罚款前要听证”的法，原来信里对这种州一句法条都没有；可是它写明了董事会执行规矩不许 arbitrary or capricious。
 * 56 个辖区查过，结论在 law-sweeps/enforcement-standard.mjs；这里只收读到原句的。
 * 得州 §202.004(a) 是反过来写的（先推定协会合理，由法院判断是否任意），写进信里帮的是对方，所以不引。
 * 佛州那条只管外观和建筑标准，罚草、罚停车时不引。 */
import { sayEntries } from './knowledge.mjs';

const both = (/** @type {string} */ x) => ({ hoa: x, condo: x });
const MAY_NOT = 'the board may not be arbitrary or capricious in taking enforcement action';

/** @type {Record<string, { hoa: string | null, condo: string | null, looks?: boolean }>} */
const STATES = {
  Connecticut: both(`If this community is governed by the Connecticut Common Interest Ownership Act, Conn. Gen. Stat. §47-244(h) says ${MAY_NOT}.`),
  Delaware: both(`If this community is governed by the Delaware Uniform Common Interest Ownership Act, 25 Del. C. §81-302 says ${MAY_NOT}.`),
  Florida: { hoa: 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.3035(1)(a) says it must reasonably and equitably apply and enforce its architectural and construction improvement standards on all parcel owners.', condo: null, looks: true },
  Kansas: both(`If this community is governed by the Kansas Uniform Common Interest Owners Bill of Rights Act, K.S.A. §58-4608(c) says ${MAY_NOT}.`),
  Louisiana: { hoa: 'If this community is governed by the Louisiana homeowners association law, La. R.S. §9:1141.50(F) says the association shall not be arbitrary or capricious in its decision to pursue or decline enforcement.', condo: null },
  Nevada: both(`If this community is governed by NRS chapter 116, §116.3102(4) says ${MAY_NOT}.`),
  Utah: {
    hoa: 'Under Utah Code §57-8a-213(3), the board may not be arbitrary, capricious, or against public policy in taking or not taking enforcement action.',
    condo: 'Under Utah Code §57-8-10.7(3), the management committee may not be arbitrary, capricious, or act against public policy in taking or not taking enforcement action.',
  },
  Vermont: both(`If this community is governed by the Vermont Common Interest Ownership Act, 27A V.S.A. §3-102(h) says ${MAY_NOT}.`),
  Washington: both(`If this community is governed by RCW chapter 64.90, RCW §64.90.405(9) says ${MAY_NOT}.`),
};
export const ENFORCEMENT_STATES = Object.keys(STATES);
const LOOKS = /\b(paint\w*|colou?rs?|fences?|roof\w*|shingles?|sheds?|windows?|doors?|siding|decks?|patios?|driveways?|pavers?|gates?|pergolas?|gutters?|shutters?|additions?|walls?|solar)\b/i;

/** 知识条目：哪个州、哪类房子、罚的是不是外观 → 引哪一句。
 * @type {import('./knowledge.mjs').Entry[]} */
export const ENFORCEMENT_ENTRIES = Object.entries(STATES).flatMap(([state, x]) =>
  /** @type {const} */ ([['planned_community', x.hoa], ['condo', x.condo]]).flatMap(([housing, say]) => (say ? [{
    slot: 'law', when: { state: [state], housing: [housing], ...(x.looks ? { looks: true } : {}) }, say, law: { cite: say.match(/§[\d.:a-z-]+(?:\([\da-zA-Z]+\))*/i)?.[0] ?? '', sweep: 'enforcement-standard' },
  }] : [])));

/** 信里的一段；该州或该类房子没有，就是空数组。about：罚的是什么，只有佛州要看。 */
export const enforcementLines = (/** @type {string} */ state, condo = false, about = '') =>
  sayEntries(ENFORCEMENT_ENTRIES, 'law', { state, housing: condo ? 'condo' : 'planned_community', looks: LOOKS.test(about) }).flatMap((x) => ['', x]);
