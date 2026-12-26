// 开庭日期提醒（court_date_case）的经过。业主回的那几行（DATE、SERVED、ORDER、DONE）程序不记步骤，
// 时间从收件表里找：这类信入库前正文已裁到只剩指令那一行。
import { command } from '../court-date.mjs';
import { funnelSteps, iso, mailed, said } from '../matter-line-funnel.mjs';

const address = (from) => (/<([^>]*)>/.exec(String(from))?.[1] ?? String(from)).trim().toLowerCase();

function replied({ kind, date }) {
  if (kind === 'date') return date ? said('gave_court_date', { on: date }) : null;
  if (kind === 'served') return said('said_papers_served');
  if (kind === 'order') return said('gave_order_end_date', date ? { on: date } : undefined);
  if (kind === 'denied' || kind === 'done') return said('reported_back');
  return null;
}

export const source = {
  name: 'court_date',
  async read(db, ref) {
    // date_set 和收件表里的 DATE 是同一件事，用收件表的（带得上日期）。
    const steps = await funnelSteps(db, 'court_date', ref, (s) => (s === 'date_set' ? null : mailed(s)));
    const [c] = await db`select owner_email from fretgone.court_date_case where reference = ${ref}`;
    if (!c) return steps;
    const mail = await db`select sender, body, received_at from fretgone.gmail_inbound_email where subject ilike ${`%[FG-CD-${ref}]%`} and received_at is not null order by received_at`;
    for (const m of mail) {
      if (address(m.sender) !== String(c.owner_email).toLowerCase()) continue; // 只认本人
      const known = replied(command(m.body));
      if (known) steps.push({ at: iso(m.received_at), ...known });
    }
    // 在页面上点“把开庭日期发给我们”。
    const taps = await db`select created_at from fretgone.funnel_event where flow = 'filing_ref' and ref = ${ref} order by id`;
    for (const t of taps) steps.push({ at: iso(t.created_at), who: 'owner', did: 'send_tapped', facts: { kind: 'court_date' }, sure: 'hard' });
    return steps.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  },
};
