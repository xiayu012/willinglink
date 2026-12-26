// 把维修办下来（repair_case）的经过。到期提醒没记时间，接不上。
import { funnelSteps, said, toBoard } from '../matter-line-funnel.mjs';

const STEP = { sent_to_board: toBoard, closed: said('reported_back') };

export const source = {
  name: 'repair',
  read: (db, ref) => funnelSteps(db, 'repair', ref, (s) => STEP[s] ?? null),
};
