// 申请装充电桩（ev_charger_case）的经过。到期提醒没记时间，接不上。
import { funnelSteps, said, toBoard } from '../matter-line-funnel.mjs';

const STEP = {
  sent_to_board: toBoard,
  reply_approved: said('reported_back'),
  reply_denied: said('reported_back'),
  reply_done: said('reported_back'),
};

export const source = {
  name: 'ev_charger',
  read: (db, ref) => funnelSteps(db, 'ev_charger', ref, (s) => STEP[s] ?? null),
};
