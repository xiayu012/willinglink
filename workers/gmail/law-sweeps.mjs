// 查法条必须查遍全美（2026-12-19 jimmy：“正在开发的时候，就要看一下别的州，整个美国所有的州的法律都看一下……比如说华盛顿 D.C.，
// 比如说波多黎各。反正只要是美国，都要查阅法律”）。写在记忆里的原则没有被执行（当天合并 78 次，总纲只打开过 1 次），所以由测试强制：
// 代码里每出现一条新的法条引用，这里必须有一条记录，把下面 56 个辖区逐个交代清楚，否则 law-sweeps.test.mjs 失败。
import { MEETING_STATES } from './special-meeting-states.mjs';

export const JURISDICTIONS = MEETING_STATES;

/**
 * 一条记录 = 一个手段（比如“太阳能申请逾期视为批准”）。
 * citations：这次写进代码的引用原文（和代码里一字不差，如 '§714(e)(2)'）。
 * where：每个辖区一项，三种之一：
 *   { has: '引用', url }   读过官方原文，有这条手段
 *   { none: true, url }    查过官方原文或官方目录，没有
 *   { blocked: '原因', url } 官网打不开或要付费（不绕过），信里对这个辖区不写法条
 * @type {{ topic: string, checked: string, citations: string[], where: Record<string, { has?: string, none?: boolean, blocked?: string, url: string }> }[]}
 */
export const SWEEPS = [];
