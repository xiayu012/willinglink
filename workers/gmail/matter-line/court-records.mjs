// 靠法院要记录的个案（court_records_case）。表里只有当前 stage，有日期的几步才写；起诉材料哪天寄的，只有还停在那一步时看得出（updated_at）。
// 没有 funnel_event：案子结了以后，起诉材料寄出的时间接不上。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'court-records',
  async read(db, ref) {
    const [c] = await db`select stage, created_at, updated_at, to_char(request_sent_on,'YYYY-MM-DD') as asked, to_char(final_sent_on,'YYYY-MM-DD') as final from fretgone.court_records_case where reference = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: 'us', did: 'records_packet_sent', to: 'owner', sure: 'hard' }];
    if (c.asked) out.push({ at: c.asked, day: true, who: 'owner', did: 'records_request_sent', to: 'board', sure: 'soft' });
    if (c.final) out.push({ at: c.final, day: true, who: 'us', did: 'final_notice_draft_sent', to: 'owner', sure: 'hard' });
    if (c.stage === 'filing_sent') out.push({ at: iso(c.updated_at), who: 'us', did: 'court_papers_sent', to: 'owner', sure: 'hard' });
    if (c.stage === 'closed') out.push({ at: iso(c.updated_at), who: 'owner', did: 'said_records_came', to: 'us', sure: 'soft' });
    return out;
  },
};
