// 纠正账户（account_dispute_case）的经过。
import { dateOnLast, funnelSteps, mailed, said, toBoard, written } from '../matter-line-funnel.mjs';

const STEP = {
  letter_emailed: written,
  sent_to_board: toBoard,
  reply_sent: { who: 'owner', did: 'letter_sent', to: 'board', sure: 'soft' },
  reply_bad_date: said('replied_to_us'),
  reply_done: said('reported_back'),
  followup_emailed: mailed('followup'),
};

export const source = {
  name: 'account_dispute',
  async read(db, ref) {
    const steps = await funnelSteps(db, 'account_dispute', ref, (s) => STEP[s] ?? null);
    if (!steps.length) return steps;
    const [c] = await db`select to_char(letter_sent_on,'YYYY-MM-DD') as sent from fretgone.account_dispute_case where reference = ${ref}`;
    dateOnLast(steps.filter((s) => s.sure === 'soft'), 'letter_sent', c?.sent);
    return steps;
  },
};
