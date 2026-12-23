// 查法条必须查遍全美（2026-12-19 jimmy：“正在开发的时候，就要看一下别的州，整个美国所有的州的法律都看一下……比如说华盛顿 D.C.，
// 比如说波多黎各。反正只要是美国，都要查阅法律”）。写在记忆里的原则没有被执行（当天合并 78 次，总纲只打开过 1 次），所以由测试强制：
// 代码里每出现一条新的法条引用，这里必须有一条记录，把下面 56 个辖区逐个交代清楚，否则 law-sweeps.test.mjs 失败。
// 一个主题一个文件，放在 law-sweeps/ 文件夹里，这里自动收齐：加一条就是加一个文件，不用登记，几个分支同时加也不会撞（2026-12-23）。
// 收齐靠运行时扫文件夹，网页打包不认：网站代码要用哪一条，就直接 import 那一个文件（如 law-sweeps/towing.mjs），不要 import 这里。
import { readdirSync } from 'node:fs';
import { MEETING_STATES } from './special-meeting-states.mjs';

export const JURISDICTIONS = MEETING_STATES;
const dir = new URL('./law-sweeps/', import.meta.url);

/**
 * 一条记录 = 一个文件（export default { topic, checked, citations, where }）= 一个手段（比如“太阳能申请逾期视为批准”）。
 * citations：这次写进代码的引用原文（和代码里一字不差，如 '§714(e)(2)'）。
 * where：每个辖区一项，三种之一：
 *   { has: '引用', quote: '读到的原句', url }   读到条文原文，有这条手段。quote 逐字照抄条文，不翻译、不概括
 *     （2026-12-24 起必填；以前读的、没留原句的，给那个辖区写 checked: '当时的日期'，不冒充今天读过）
 *   { none: true, url }    读过条文或可靠总表，没有
 *   { blocked: '原因', url, tried: [三个以上实际查过的网址] } 换过多种来源仍读不到，信里对这个辖区不写法条
 * 来源不限于州政府官网（2026-12-19 jimmy：“只要能够查到法律不就够了吗”）：法律转载站、研究机构总表、转引原文的文章都可以，
 * 官网打不开就换来源。人机验证不去破解，换别处。要钱、期限、后果写进信里的，必须读到条文原句。
 * @type {{ topic: string, checked: string, citations: string[], where: Record<string, { has?: string, quote?: string, checked?: string, none?: boolean, blocked?: string, url: string }> }[]}
 */
export const SWEEPS = await Promise.all(
  readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort().map(async (f) => (await import(new URL(f, dir).href)).default),
);
