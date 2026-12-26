// 特别摊派（special_assessment*）：起草、给业主的信、各户的票、收款记录、业主在页面或邮件里说的话（只记说过，不带原文）。不写通没通过。
const iso = (d) => new Date(d).toISOString();

const EVENTS = {
  result: ['board', 'vote_closed', undefined, 'hard'],
  plan: ['board', 'plan_or_owner_change_recorded', undefined, 'hard'],
  ask_plan: ['owner', 'asked_for_plan', 'board', 'hard'],
  says_paid: ['owner', 'said_paid', 'board', 'soft'],
  owner: ['owner', 'wrote_on_page', 'board', 'hard'],
  email: ['owner', 'email_came', 'board', 'mid'],
  answer: ['board', 'answered_owner', 'owner', 'hard'],
};
/** 没通过时寄的那封叫 failed，线上不写成没成。 */
const LETTER = { failed: 'vote_result' };

export const source = {
  name: 'special-assessment',
  async read(db, ref) {
    const [c] = await db`select created_at from fretgone.special_assessment where ref = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: 'board', did: 'assessment_drafted', sure: 'hard' }];
    const letters = await db`select id, kind, sent_at from fretgone.special_assessment_letter where ref = ${ref} and status = 'sent' order by sent_at`;
    const mail = await db`select letter_id, status, count(*)::int as n from fretgone.special_assessment_mail where ref = ${ref} group by letter_id, status`;
    for (const l of letters) {
      if (!l.sent_at) continue;
      const mine = mail.filter((m) => m.letter_id === l.id);
      out.push({ at: iso(l.sent_at), who: 'board', did: 'letter_approved', to: 'owner', facts: { kind: LETTER[l.kind] ?? String(l.kind), ...Object.fromEntries(mine.map((m) => [m.status, m.n])) }, sure: 'hard' });
    }
    const votes = await db`select yes, counted, method, at from fretgone.special_assessment_vote where ref = ${ref} order by at`;
    for (const v of votes) {
      const byBoard = v.method === 'paper' || v.method === 'meeting';
      out.push({ at: iso(v.at), who: byBoard ? 'board' : 'owner', did: byBoard ? 'vote_recorded' : v.counted ? 'voted' : 'said_plan_to_vote', facts: { yes: v.yes, method: v.method }, sure: byBoard || !v.counted ? 'soft' : 'hard' });
    }
    const money = await db`select amount, at from fretgone.special_assessment_money where ref = ${ref} order by id`;
    for (const m of money) out.push({ at: iso(m.at), who: 'board', did: Number(m.amount) < 0 ? 'entry_reversed' : 'payment_recorded', facts: { amount: Number(m.amount) }, sure: 'soft' });
    const events = await db`select kind, at from fretgone.special_assessment_event where ref = ${ref} order by at`;
    for (const e of events) {
      const known = EVENTS[String(e.kind).split(':')[0]];
      if (!known) continue;
      const [who, did, to, sure] = known;
      out.push({ at: iso(e.at), who, did, ...(to ? { to } : {}), sure });
    }
    return out;
  },
};
