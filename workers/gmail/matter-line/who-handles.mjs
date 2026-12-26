// 各方各认各的事（who_*）：发起、发给各方、谁认了或说不归他、加人、办完一项。事项原文、原因、名字不带。
// 进入“再给七天”“交回发起人”和撤回的时间表里没存，这几步接不上。
const iso = (d) => new Date(d).toISOString();

/** part 是发起人自己写的称呼，认成角色可能认错。 */
export const roleOf = (p) => (p.starter ? 'owner' : /board|associat|\bhoa\b|director|president/i.test(p.part) ? 'board' : /manag|leasing/i.test(p.part) ? 'manager' : /city|county|court|department/i.test(p.part) ? 'office' : 'other');

export const source = {
  name: 'who-handles',
  async read(db, ref) {
    const [c] = await db`select created_at, sent_at from fretgone.who_case where ref = ${ref}`;
    if (!c) return [];
    const out = [{ at: iso(c.created_at), who: 'owner', did: 'list_drafted', sure: 'hard' }];
    const people = await db`select id, part, starter, added_by, created_at from fretgone.who_person where ref = ${ref}`;
    const role = new Map(people.map((p) => [p.id, roleOf(p)]));
    const items = await db`select id, n, done_at, done_by from fretgone.who_item where ref = ${ref} order by n`;
    if (c.sent_at) out.push({ at: iso(c.sent_at), who: 'owner', did: 'list_sent', facts: { parties: people.filter((p) => !p.starter && !p.added_by).length, items: items.length }, sure: 'hard' });
    for (const p of people) if (p.added_by) out.push({ at: iso(p.created_at), who: role.get(p.added_by) ?? 'unknown', did: 'party_added', to: role.get(p.id), sure: 'mid' });
    const n = new Map(items.map((i) => [i.id, i.n]));
    const answers = await db`select item_id, person_id, mine, to_char(by_date,'YYYY-MM-DD') as by_date, at from fretgone.who_answer where ref = ${ref} order by at`;
    for (const a of answers) out.push({ at: iso(a.at), who: role.get(a.person_id) ?? 'unknown', did: a.mine ? 'took_item' : 'said_not_theirs', facts: { item: n.get(a.item_id) ?? 0, ...(a.by_date ? { by: a.by_date } : {}) }, sure: 'mid' });
    for (const i of items) if (i.done_at) out.push({ at: iso(i.done_at), who: role.get(i.done_by) ?? 'unknown', did: 'item_ticked', facts: { item: i.n }, sure: 'soft' });
    return out;
  },
};
