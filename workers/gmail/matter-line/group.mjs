// “大家一起”邀请邻居（group_case、group_reply）。邻居改主意时回复会被覆盖，只剩最后一次的时间。
// 接不上的：发起人回 DONE 或到期关掉的时刻（只有汇总发出的那一步有时间）。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'group',
  async read(db, ref) {
    const [c] = await db`select created_at, coalesce(array_length(invited, 1), 0)::int as people, to_char(count_due, 'YYYY-MM-DD') as due from fretgone.group_case where reference = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: 'owner', did: 'neighbors_invited', to: 'owner', facts: { people: c.people, answer_by: c.due }, sure: 'mid' }];
    const replies = await db`select answer, received_at from fretgone.group_reply where reference = ${ref} order by received_at`;
    for (const r of replies) out.push({ at: iso(r.received_at), who: 'owner', did: 'neighbor_replied', to: 'owner', facts: { answer: String(r.answer) }, sure: 'mid' });
    const sent = await db`select created_at from fretgone.funnel_event where flow = 'group_tally' and step = 'summary_sent' and ref = ${ref} order by id`;
    for (const s of sent) out.push({ at: iso(s.created_at), who: 'us', did: 'count_sent', to: 'owner', sure: 'hard' });
    return out;
  },
};
