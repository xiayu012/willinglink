// 我们替他发出去的提醒和通知（fretgone.outbox，event 写成 “类别:案号”）。发出去不等于对方看到。
export const source = {
  name: 'outbox',
  async read(db, ref) {
    const rows = await db`select event, status, tried, sent_at, replied_at, created_at from fretgone.outbox where split_part(event, ':', 2) = ${ref} order by id`;
    return rows.flatMap((r) => {
      const kind = String(r.event).split(':')[0].slice(0, 40);
      const sent = (r.sent_at ?? []).map((at, i) => ({ at: new Date(at).toISOString(), who: 'us', did: 'notice_sent', to: 'owner', facts: { kind, channel: String(r.tried?.[i] ?? '').split(':')[0] }, sure: 'hard' }));
      return [...sent, ...(r.replied_at ? [{ at: new Date(r.replied_at).toISOString(), who: 'owner', did: 'spoke_after_notice', to: 'us', facts: { kind }, sure: 'soft' }] : [])];
    });
  },
};
