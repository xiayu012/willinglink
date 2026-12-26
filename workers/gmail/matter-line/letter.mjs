// 发给董事会、抄送我们带案号的信（escalation_case），和它后来的事（case_event、funnel_event）。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'letter',
  async read(db, ref) {
    const out = [];
    const [c] = await db`select stage, created_at, coalesce(array_length(recipients, 1), 0)::int as people, to_char(follow_due,'YYYY-MM-DD') as due from fretgone.escalation_case where reference = ${ref}`;
    if (c) out.push({ at: iso(c.created_at), who: 'owner', did: 'letter_sent', to: 'board', facts: { people: c.people, answer_by: c.due }, sure: 'hard' });
    const events = await db`select event, at, facts from fretgone.case_event where ref = ${ref} order by id`;
    for (const e of events) {
      const f = e.facts ?? {};
      if (e.event === 'reply_received') {
        // 自动回复不算有人回；回信人是不是收信人本人，决定这算不算董事会回了。
        out.push({ at: iso(e.at), who: f.auto ? 'unknown' : f.addressee ? 'board' : 'other', did: f.auto ? 'auto_reply' : 'reply_came', to: 'owner', ...(f.kind ? { facts: { kind: String(f.kind).slice(0, 40) } } : {}), sure: 'mid' });
      } else if (e.event === 'follow_due') {
        // 只知道没有回信抄送到我们这里，不等于对方没回。
        out.push({ at: iso(e.at), who: 'us', did: 'answer_day_came', to: 'owner', facts: { reply_seen: Boolean(f.replied) }, sure: 'hard' });
      } else if (e.event === 'photos_added') out.push({ at: iso(e.at), who: 'owner', did: 'photos_added', facts: { photos: Number(f.photos) || 0 }, sure: 'hard' });
      else if (e.event === 'survey_done') out.push({ at: iso(e.at), who: 'us', did: 'survey_closed', facts: { answered: Number(f.answered) || 0, homes: Number(f.homes) || 0 }, sure: 'hard' });
    }
    return out;
  },
};
