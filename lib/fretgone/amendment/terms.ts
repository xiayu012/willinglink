// 改规定允许装新东西（围栏、棚子、空调外机）时，几件事先写进条文，免得通过以后邻居之间吵（2026-12-23）。
// 起因：r/HOA 15x8tgz，北卡新小区想允许隐私围栏，40% 的房子已按旧规定装了铁围栏，而且装在两家的界线上、费用平摊。
// 提问的人担心：后来的人只能往自己院子里退、两道围栏之间的缝没人管、守规定的人反而要花两次钱。
// 都是业主自己提的条文，由他勾、由全体业主表决；不是法律规定，所以不引法条。不勾就一条都不加。
export const TERMS = {
  keep: "Anything already installed under the earlier rule may stay. Its owner does not have to change or replace it.",
  consent: "Anything on a shared property line needs the written agreement of both owners. Without that agreement, it is built entirely on the builder's own lot.",
  cost: "Owners who agree to share something on the line split its cost and upkeep equally, unless they agree otherwise in writing.",
  gap: "An owner who builds next to something already on the line keeps up the strip of land left between the two.",
  survey: "Before building near a property line, the owner has the line marked by a licensed surveyor.",
} as const;
export type Term = keyof typeof TERMS;

/** 勾中的几条接在提案全文后面，编号；没勾就原样。认不得的不要，正文里已有同一句的不重复。 */
export function withTerms(proposal: string, picked: readonly string[]): string {
  const body = proposal.trim();
  const lines = (Object.keys(TERMS) as Term[]).filter((k) => picked.includes(k) && !body.includes(TERMS[k])).map((k) => TERMS[k]);
  return lines.length ? `${body}\n\nHow this change applies:\n${lines.map((x, i) => `${i + 1}. ${x}`).join("\n")}` : body;
}
