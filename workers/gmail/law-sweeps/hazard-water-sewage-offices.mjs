import { hazardOffice } from '../hazard-offices.mjs';
import { MEETING_STATES } from '../special-meeting-states.mjs';

export default {
  topic: '停水、污水该向哪个州部门举报（report-hazard，部门名单在 hazard-offices.mjs）',
  checked: '2026-12-23',
  // 消防和建筑归市县，全国一样，不逐州列；州消防局在 hazard-offices.mjs。
  citations: [],
  where: Object.fromEntries(MEETING_STATES.map((s) => {
    const water = hazardOffice(s, 'water');
    const sewage = hazardOffice(s, 'sewage');
    return [s, { has: water.name === sewage.name ? water.name : `${water.name}（水）; ${sewage.name}（污水）`, url: water.url }];
  })),
};
