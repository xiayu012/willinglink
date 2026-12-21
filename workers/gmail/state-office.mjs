// 资料在 state-offices.mjs；这里把它和 56 辖区的查证记录合起来，给网站 AI 用。
import { SWEEPS } from './law-sweeps.mjs';
import { OFFICES } from './state-offices.mjs';

const RECORD = SWEEPS.find((s) => s.topic.startsWith('州级受理业主对协会投诉的部门'));

/** 给 AI 的答案：读过原文的给全部条件；查过没有的明说没有；没查实的叫它自己去查。 @param {string} state */
export function stateOffice(state) {
  const found = /** @type {Record<string, any>} */ (OFFICES)[state];
  if (found) return { state, ...found, checked: 'We read this statute. Tell them what it can and cannot do, what must come first, the deadline and the cost, and to check the current form on the office\'s own site.' };
  const w = /** @type {Record<string, any>} */ (RECORD?.where ?? {})[state];
  if (!w) return { error: 'use the full name of a US state or territory' };
  if (w.none) return { state, none: 'We searched this state\'s association statutes and found no state office set up for owners\' complaints against an association. Say so briefly and lean on another outside party: a city or county inspector, a court, an insurer, the other owners. A general consumer complaint to the attorney general may still be possible, but it is not an association office.' };
  return { state, unsure: 'Not confirmed for this state. Search once for it, and say it needs confirming.' };
}

export const OFFICE_STATES = Object.keys(OFFICES);
