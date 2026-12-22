// 价钱，单位美分。浏览器和服务器都从这里拿；收多少以服务器为准。
/** 一来就送的 */
export const GIFT = 100;
/** 下载一张，归公司的连接费 */
export const LINK_FEE = 10;
/** 别人用场记板做的，再加这些给创作者 */
export const CREATOR_FEE = 10;
/** 场记板画一张 */
export const SCENE_FEE = 8;
/** 充一次 */
export const TOP_UP = 500;

/** 先用送的，不够的从他自己的钱包出。创作者只从钱包出的那部分里拿。 */
export function split(cost: number, gift: number, creator: boolean) {
  const free = Math.min(cost, gift);
  const paid = cost - free;
  const theirs = creator ? Math.min(CREATOR_FEE, paid) : 0;
  return { free, paid, theirs, ours: paid - theirs };
}

/** 提现（老板 2026-12-22）：钱包里的加上送的满 $1 才能提；送的本身不能提。 */
export const CASH_OUT_MIN = 100;
/** 提现时付网费：从提的钱里扣，交给公司（Pimlico 垫的网费是公司付的） */
export const CASH_OUT_FEE = 2;

export const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;
