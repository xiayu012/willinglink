/* 知识条目（2026-12-23 jimmy：功能这层要打散。轮子和路是代码，法条和“这种情况该问的话”是数据，按事实条件挂着，不属于哪一个功能）。
 * 一条 = 什么事实下（when，不成立的写 not）、放在信的哪一块（slot）、哪一句话（say），引了法条的写清哪一条（law）。
 * 条件只有三种写法：列表（事实是其中之一；事实本身是列表时，有一样对上就算）、true（填了）、false（没填）。
 * 同一件事实要同时有两样（例如既没年会、又没公布当选人），when 写成两组，每组都要成立。
 * 事实的名字和卡（lib/fretgone/card/card.ts）一样的就用卡上的名字，例如 housing: 'condo'；州用全名，和信一样。
 * 句子里的 {名字} 换成那个事实。不同说法写成两条、条件互斥，不在句子里做判断。
 * 法条原句不抄第二份：law.sweep 是 law-sweeps/ 里的文件名，那里有这个州的原句和网址；knowledge.test.mjs 逐条核对，没有原句的不过。
 * （这些信也在浏览器里生成，所以这里不 import law-sweeps，免得把全美原句都带进网页。） */

/** @typedef {Record<string, readonly string[] | boolean>} Cond */
/** @typedef {{ slot: string, when?: Cond | readonly Cond[], not?: Cond, say: string, law?: { cite: string, sweep: string } }} Entry */
/** @typedef {Record<string, string | boolean | readonly string[] | undefined>} Facts */

const filled = (/** @type {Facts[string]} */ x) => (Array.isArray(x) ? x.length > 0 : Boolean(x));
/** @param {Facts} facts @param {string} key @param {Cond[string]} want */
const holds = (facts, key, want) => {
  const have = Object.hasOwn(facts, key) ? facts[key] : undefined;
  if (typeof want === 'boolean') return filled(have) === want;
  return (Array.isArray(have) ? have : [have]).some((x) => want.includes(/** @type {string} */ (x)));
};

/** 这些事实下用得上的条目，按写的先后。 @param {readonly Entry[]} entries @param {Facts} facts */
export const pickEntries = (entries, facts) => entries.filter((e) =>
  [e.when ?? {}].flat().every((group) => Object.entries(group).every(([k, want]) => holds(facts, k, want))) && !Object.entries(e.not ?? {}).some(([k, want]) => holds(facts, k, want)));

/** 某一块要写的句子。 @param {readonly Entry[]} entries @param {string} slot @param {Facts} facts */
export const sayEntries = (entries, slot, facts) => pickEntries(entries, facts).filter((e) => e.slot === slot)
  .map((e) => e.say.replace(/\{(\w+)\}/g, (_, k) => String(facts[k] ?? '')));
