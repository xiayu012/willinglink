// 对留置权提异议（lien_contest_case）的经过。
import { dateOnLast, funnelSteps, mailed, said } from '../matter-line-funnel.mjs';

const step = (s) => (s === 'date_set' ? said('gave_served_date')
  : s === 'sued' || s === 'no_suit' ? said('reported_back', { answer: s })
    : s === 'done' ? said('reported_back')
      : s === 'near' || s === 'after' ? mailed(s) : null);

export const source = {
  name: 'lien_contest',
  async read(db, ref) {
    const steps = await funnelSteps(db, 'contest_lien', ref, step);
    if (!steps.length) return steps;
    const [c] = await db`select to_char(served_on,'YYYY-MM-DD') as day from fretgone.lien_contest_case where reference = ${ref}`;
    return dateOnLast(steps, 'gave_served_date', c?.day);
  },
};
