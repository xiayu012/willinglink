// 协会能不能用一条规矩管业主自己家里的事，包括业主自己花钱找哪家公司（2026-12-23，读帖 r/HOA 1atib6i：俄亥俄州公寓，协会停了
// 垃圾回收，几户自己签了一家公司，董事会要他们退掉、改签原来的垃圾公司，拿手册里“协会与承包商签约”那一句当依据）。
// 56 个辖区的结论在 law-sweeps/home-choice.mjs，这里只收读到条文原句的，分两种：
//   vendor：直接写了不能只因为那家公司不在协会名单上就不让业主请它；
//   limit：协会定的规矩要管到家里面的使用和行为，只能是为了落实声明书，或管那些妨碍别人的事；各州写法不同，照各州原意写。
// 这些条文多数留了口子（声明书另有规定、确实影响别人），所以信里请对方认为不适用时说明原因，不说董事会一定无权。
const UNIT = (cite, extra = '') => `Under ${cite}, ${extra}an association may adopt rules that affect the use of a home or behavior in it only for limited purposes: chiefly to carry out the declaration, or to regulate conduct that violates the declaration or adversely affects other homes or the common areas.`;
const both = (x) => ({ hoa: x, condo: x });

/** @type {Record<string, { hoa?: { cite: string, law: string }, condo?: { cite: string, law: string } }>} */
export const HOME_LIMIT = {
  California: both({ cite: 'Cal. Civ. Code §4350', law: 'Under Cal. Civ. Code §4350, a rule made by the board is valid and enforceable only if it is in writing, within the authority the board has by law or under the governing documents, consistent with them, properly adopted, and reasonable.' }),
  Connecticut: both({ cite: 'Conn. Gen. Stat. §47-261b(f)', law: UNIT('Conn. Gen. Stat. §47-261b(f)') }),
  Delaware: both({ cite: '25 Del. C. §81-320(d)', law: UNIT('25 Del. C. §81-320(d)', 'unless the declaration allows more, ') }),
  Hawaii: { condo: { cite: 'HRS §514B-105(b)', law: 'Under HRS §514B-105(b), unless the declaration or bylaws allow more, a condominium association may adopt rules that affect the use of a unit or behavior in it only for limited purposes: chiefly to prevent a use that violates the declaration or bylaws, or to regulate conduct that violates them or unreasonably interferes with other owners.' } },
  Kansas: both({ cite: 'K.S.A. §58-4617(f)', law: UNIT('K.S.A. §58-4617(f)') }),
  Louisiana: { hoa: { cite: 'La. R.S. §9:1141.37(E)', law: UNIT('La. R.S. §9:1141.37(E)') } },
  Minnesota: both({ cite: 'Minn. Stat. §515B.3-102(a)(1)', law: 'Under Minn. Stat. §515B.3-102(a)(1), an association may adopt rules on the use of a home when the use may endanger the health, safety or welfare of others, involves noise or other disturbing activity, or may damage the common elements or other homes, and its rules may not be inconsistent with the declaration.' }),
  Ohio: { condo: { cite: 'Ohio Revised Code §5311.081(B)(5)', law: 'Under Ohio Revised Code §5311.081(B)(5), a condominium board may adopt rules on the use of units when the actions those rules regulate affect the common elements or other units.' } },
  Vermont: both({ cite: '27A V.S.A. §3-120(f)', law: UNIT('27A V.S.A. §3-120(f)') }),
  Washington: both({ cite: 'RCW §64.90.510(10)', law: UNIT('RCW §64.90.510(10)') }),
};
/** @type {typeof HOME_LIMIT} */
export const OWN_VENDOR = {
  Florida: { hoa: { cite: 'Fla. Stat. §720.3075(3)(e)', law: 'Under Fla. Stat. §720.3075(3)(e), homeowners\' association documents may not stop an owner from hiring a contractor or worker for their own parcel, or letting one in, solely because it is not on the association\'s preferred vendor list.' } },
  Utah: {
    hoa: { cite: 'Utah Code §57-8a-218(22)(c)', law: 'Under Utah Code §57-8a-218(22)(c), an association rule may not restrict a person from hiring a contractor or worker solely because it is not on the association\'s preferred vendor list.' },
    condo: { cite: 'Utah Code §57-8-8.1(13)(b)', law: 'Under Utah Code §57-8-8.1(13)(b), a condominium rule may not restrict a person from hiring a contractor or worker solely because it is not on the association\'s preferred vendor list.' },
  },
};

const pick = (table, state, condo) => table[state]?.[condo ? 'condo' : 'hoa'] ?? null;
/** 信里的法条段落；没有就是空的。 @param {{ state?: string, condo?: boolean, service?: boolean, inside?: boolean }} o @returns {string} */
export function homeChoiceLaw({ state = '', condo = false, service = false, inside = false }) {
  if (!service && !inside) return '';
  const r = (service && pick(OWN_VENDOR, state, condo)) || pick(HOME_LIMIT, state, condo);
  return r ? `${r.law} If you believe this law does not cover our community, or that the restriction fits it, please tell me why.` : '';
}

/** 他自己请了公司，董事会要他退掉或改用它挑的那家。 @param {string} said */
export function ownCompany(said) {
  const s = String(said || '').replace(/[’‘]/g, "'");
  const mine = /\b(on (my|our) own|my own|our own|privately|for (my|our) (own )?(unit|home|house)|myself|ourselves)\b/i.test(s) && /\b(contract(ed|or|ing)?|sign(ed)? up|hir(ed|e|ing)|service|company|vendor|provider)\b/i.test(s);
  const push = /\b(board|HOA|association|manager|management)\b[^.!?]{0,120}\b(pressur\w+|cancel|must use|have to use|only (use|allow)|require[sd]?|make us use|forc\w+|not allowed|won't let|doesn't like)\b/i.test(s) && /\b(vendor|company|companies|provider|contractor|trash|recycling|internet|cable|pest|landscap\w+)\b/i.test(s);
  return mine && push;
}
