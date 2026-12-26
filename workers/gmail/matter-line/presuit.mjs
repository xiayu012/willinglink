// 起诉前要约（presuit_case）的经过。
import { dateOnLast, funnelSteps, mailed, said } from '../matter-line-funnel.mjs';

// done、settled、nodeal 只记“回信说了情况”，不写结果。
const ANSWER = new Set(['agreed', 'refused', 'noreply', 'notheld']);
const REMINDER = new Set(['soon', 'outcome', 'near', 'answer']);
const step = (s) => (s === 'date_set' ? said('gave_date')
  : ANSWER.has(s) ? said('reported_back', { answer: s })
    : ['done', 'settled', 'nodeal'].includes(s) ? said('reported_back')
      : REMINDER.has(s) ? mailed(s) : null);

export const source = {
  name: 'presuit',
  async read(db, ref) {
    const steps = await funnelSteps(db, 'presuit_offer', ref, step);
    if (!steps.length) return steps;
    const [c] = await db`select to_char(clock_on,'YYYY-MM-DD') as day from fretgone.presuit_case where reference = ${ref}`;
    return dateOnLast(steps, 'gave_date', c?.day);
  },
};
