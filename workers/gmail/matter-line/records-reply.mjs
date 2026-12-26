// 董事会答复查账请求（records_reply_case 和它在 funnel_event 里的事）。这里 board 是用我们的一方，owner 是来要记录的人。
const iso = (d) => new Date(d).toISOString();

const STEP = {
  answer_sent: ['board', 'answer_letter_sent', 'owner', 'mid'],
  manager_sent: ['board', 'preparation_list_sent', 'manager', 'mid'],
  done: ['board', 'said_records_given', 'us', 'soft'],
  stop: ['board', 'asked_to_stop', 'us', 'soft'],
  moved: ['board', 'moved_the_date', 'us', 'soft'],
  mail_due: ['us', 'reminder_mail_sent', 'board', 'hard'],
  mail_after: ['us', 'check_in_sent', 'board', 'hard'],
};

export const source = {
  name: 'records-reply',
  async read(db, ref) {
    const [c] = await db`select to_char(received_on,'YYYY-MM-DD') as received, to_char(due_on,'YYYY-MM-DD') as due from fretgone.records_reply_case where reference = ${ref}`;
    if (!c) return [];
    const out = [{ at: c.received, day: true, who: 'board', did: 'request_received', facts: { answer_by: c.due }, sure: 'mid' }];
    for (const e of await db`select step, created_at from fretgone.funnel_event where flow = 'records_reply' and ref = ${ref} order by id`) {
      const known = STEP[e.step];
      if (known) out.push({ at: iso(e.created_at), who: known[0], did: known[1], to: known[2], sure: known[3] });
    }
    return out;
  },
};
