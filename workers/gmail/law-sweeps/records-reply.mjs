import { REPLY_LAW } from '../records-reply-rules.mjs';
import { MEETING_STATES } from '../special-meeting-states.mjs';

export default {
  topic: '董事会答复查账请求：期限、收费上限、哪些依法可以不给、能不能问理由（records-reply，规则在 records-reply-rules.mjs）',
  checked: '2026-12-23',
  // 每条都读过条文。读到的是哪部法、网址、天数、可扣的几类都在规则表里；美属萨摩亚没有管业主协会的查阅条文，只有一般公司股东查账。
  citations: ['§100.480', '§10A-3-2.32', '§116.31175', '§14-3-1602', '§32-25.5-3-3', '§33-1258', '§33-1805', '§356-B:37-e', '§450.2487', '§47-24-2', '§47C-3-118', '§47F-3-118', '§48-66-102', '§499C.2', '§514B-154', '§5215(d)', '§5316', '§57-8-17', '§57-8a-227', '§66-27-417', '§720.303', '§94.670'],
  where: Object.fromEntries(MEETING_STATES.map((s) => {
    const { hoa, condo } = REPLY_LAW[s];
    return [s, hoa.none ? { none: true, url: hoa.url } : { has: condo ? `${hoa.cite}；公寓 ${condo.cite}` : hoa.cite, url: hoa.url, read: '2026-12-23 人读过原文' }];
  })),
};
