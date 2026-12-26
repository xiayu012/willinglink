// 董事会不开会签书面同意（board_consent*）：起草、发给董事、各人签或投、撤回、结束。不写事项通没通过，也不带事项原文和名字。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'board-consent',
  async read(db, ref) {
    const [c] = await db`select stage, created_at, sent_at, settled_at, closed_at from fretgone.board_consent where ref = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: 'board', did: 'consent_drafted', sure: 'hard' }];
    const people = await db`select id from fretgone.board_consent_person where ref = ${ref} and active`;
    const items = await db`select id, n, decided_at from fretgone.board_consent_item where ref = ${ref} order by n`;
    if (c.sent_at) out.push({ at: iso(c.sent_at), who: 'board', did: 'consent_sent', to: 'board', facts: { directors: people.length, items: items.length }, sure: 'hard' });
    const answers = await db`select item_id, phase, answer, at from fretgone.board_consent_answer where item_id in (select id from fretgone.board_consent_item where ref = ${ref}) order by at`;
    const n = new Map(items.map((i) => [i.id, i.n]));
    for (const a of answers) out.push({ at: iso(a.at), who: 'board', did: a.phase === 'vote' ? 'voted_item' : 'signed_item', facts: { item: n.get(a.item_id) ?? 0, answer: a.answer }, sure: 'hard' });
    for (const i of items) if (i.decided_at) out.push({ at: iso(i.decided_at), who: 'us', did: 'item_closed', to: 'board', facts: { item: i.n }, sure: 'hard' });
    if (c.settled_at) out.push({ at: iso(c.settled_at), who: 'us', did: 'signing_closed', to: 'board', sure: 'hard' });
    if (c.closed_at) out.push({ at: iso(c.closed_at), who: c.stage === 'cancelled' ? 'board' : 'us', did: c.stage === 'cancelled' ? 'consent_withdrawn' : 'consent_closed', sure: 'hard' });
    return out;
  },
};
