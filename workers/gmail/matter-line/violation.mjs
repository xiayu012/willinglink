// 协会处理一位违规业主（violation_* 几张表）。信、票、钱、照片各从自己的表取时间，别的动作取 violation_event。
// 接不上的（没有当时时间）：董事逐个点头、草稿作废、听证改期或取消、正常结案。
const iso = (d) => new Date(d).toISOString();
/** 页面上的角色 → 线上的角色。邻居也是小区里的业主，记在 facts.role 里。 */
const WHO = { board: 'board', decider: 'board', owner: 'owner', neighbor: 'owner', asker: 'owner', witness: 'owner' };

/** violation_event 里只取别的表没有的那几种。事件正文只用来认是哪一种，不带出去。 */
function eventStep(kind, text, who) {
  if (kind === 'email') return { who, did: 'reply_came', sure: 'mid' };
  if (kind === 'fixed') return { who, did: 'marked_fixed', sure: 'soft' };
  if (kind === 'checked') return { who, did: 'checked_on_it', sure: 'soft' };
  if (kind === 'noticed' || kind === 'saw') return { who, did: 'saw_it', sure: 'soft' };
  if (kind === 'asked') return { who, did: 'neighbors_asked', sure: 'hard' };
  if (kind === 'closed') return { who, did: 'case_closed', sure: 'hard' };
  if (kind === 'sent' && /^Reminder\b/.test(text)) return { who: 'us', did: 'reminder_sent', to: 'owner', sure: 'hard' };
  if (kind !== 'owner') return null;
  if (/^Asked for more time\b/.test(text)) return { who: 'owner', did: 'asked_for_time', to: 'board', sure: 'hard' };
  if (/^Asked for a hearing\b/.test(text)) return { who: 'owner', did: 'asked_for_hearing', to: 'board', sure: 'hard' };
  if (/^Gave a written statement\b/.test(text)) return { who: 'owner', did: 'gave_statement', to: 'board', sure: 'hard' };
  if (/ accepted the offer to settle$/.test(text)) return { who: 'owner', did: 'accepted_settlement', to: 'board', sure: 'hard' };
  return { who: 'owner', did: 'wrote_back', to: 'board', sure: 'hard' };
}

export const source = {
  name: 'violation',
  async read(db, ref) {
    const [c] = await db`select created_at, (data ? 'evidence') as asked_court from fretgone.violation_case where ref = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: c.asked_court ? 'owner' : 'board', did: 'case_opened', sure: 'hard' }];
    const people = await db`select id, role from fretgone.violation_person where ref = ${ref}`;
    const role = new Map(people.map((p) => [p.id, p.role]));
    const events = await db`select person_id, kind, text, at from fretgone.violation_event where ref = ${ref} order by id`;
    for (const e of events) {
      const by = role.get(e.person_id);
      const step = eventStep(e.kind, String(e.text), by ? WHO[by] ?? 'unknown' : 'us');
      if (step) out.push({ at: iso(e.at), ...step, ...(by ? { facts: { role: by } } : {}) });
    }
    // 业主没留邮箱时“发出”只是备好了打印件，事件里写着。
    const printed = events.filter((e) => e.kind === 'sent' && /ready to print/.test(e.text)).map((e) => new Date(e.at).getTime());
    const letters = await db`select kind, status, created_at, sent_at, mailed_on as mailed from fretgone.violation_outbox where ref = ${ref} order by created_at`;
    for (const l of letters) {
      const facts = { kind: String(l.kind).slice(0, 40) };
      out.push({ at: iso(l.created_at), who: 'us', did: 'letter_drafted', to: 'board', facts, sure: 'hard' });
      if (l.sent_at) {
        const paper = printed.some((t) => Math.abs(t - new Date(l.sent_at).getTime()) < 60_000);
        out.push(paper
          ? { at: iso(l.sent_at), who: 'us', did: 'letter_ready_to_print', to: 'board', facts, sure: 'hard' }
          : { at: iso(l.sent_at), who: 'board', did: l.status === 'unsure' ? 'letter_send_tried' : 'letter_sent', to: 'owner', facts, sure: l.status === 'unsure' ? 'mid' : 'hard' });
      }
      if (/^\d{4}-\d\d-\d\d$/.test(l.mailed ?? '')) out.push({ at: l.mailed, day: true, who: 'board', did: 'letter_mailed', to: 'owner', facts, sure: 'soft' });
    }
    const hearings = await db`select id, at, created_at, status, owner_came from fretgone.violation_hearing where ref = ${ref} order by created_at`;
    for (const h of hearings) {
      out.push({ at: iso(h.created_at), who: 'board', did: 'hearing_time_picked', sure: 'hard' });
      if (h.status === 'done') out.push({ at: iso(h.at), who: 'board', did: 'hearing_held', facts: { owner_came: Boolean(h.owner_came) }, sure: 'mid' });
    }
    const votes = await db`select v.found, v.fine, v.at from fretgone.violation_vote v join fretgone.violation_hearing h on h.id = v.hearing_id where h.ref = ${ref} order by v.at`;
    for (const v of votes) out.push({ at: iso(v.at), who: 'board', did: 'vote_cast', facts: { found: Boolean(v.found), fine: Boolean(v.fine) }, sure: 'hard' });
    const money = await db`select kind, amount::float as amount, at from fretgone.violation_money where ref = ${ref} order by id`;
    for (const m of money) out.push({ at: iso(m.at), who: 'board', did: m.kind === 'credit' ? 'credit_given' : 'payment_recorded', facts: { amount: Number(m.amount) }, sure: 'hard' });
    const photos = await db`select role, purpose, at from fretgone.violation_photo where ref = ${ref} order by at`;
    for (const p of photos) out.push({ at: iso(p.at), who: WHO[p.role] ?? 'unknown', did: 'photo_added', facts: { role: String(p.role), purpose: String(p.purpose) }, sure: 'hard' });
    return out;
  },
};
