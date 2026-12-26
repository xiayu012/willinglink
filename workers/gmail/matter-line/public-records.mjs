// 向政府部门调记录（public_records_case 和它在 funnel_event 里的事）。
// 部门在线上写的信，表里只留最后一次是哪天。
const iso = (d) => new Date(d).toISOString();

// 第一条是哪一种：他可能从催复信、申诉信那一步才接进来。
const FIRST = { date_set: 'request_sent', letter_asked: 'request_sent', letter_late: 'reminder_letter_sent', letter_appealed: 'appeal_sent', letter_fee: 'fee_question_sent' };
const LATER = {
  // 已经有案子以后又记一次 asked，是他改了寄出日期。
  letter_asked: ['owner', 'send_date_corrected', 'us', 'soft'],
  letter_late: ['owner', 'reminder_letter_sent', 'office', 'mid'],
  letter_appealed: ['owner', 'appeal_sent', 'office', 'mid'],
  letter_fee: ['owner', 'fee_question_sent', 'office', 'mid'],
  done: ['owner', 'asked_to_stop', 'us', 'soft'],
  got: ['owner', 'said_records_came', 'us', 'soft'],
  refused: ['owner', 'said_office_refused', 'us', 'soft'],
  fee: ['owner', 'said_office_asked_fee', 'us', 'soft'],
  extended: ['owner', 'said_office_gave_new_date', 'us', 'soft'],
  noreply: ['owner', 'said_no_answer', 'us', 'soft'],
  mail_late: ['us', 'reminder_mail_sent', 'owner', 'hard'],
  mail_appeal: ['us', 'appeal_mail_sent', 'owner', 'hard'],
  mail_check: ['us', 'check_in_sent', 'owner', 'hard'],
};

export const source = {
  name: 'public-records',
  async read(db, ref) {
    const [c] = await db`select to_char(sent_on,'YYYY-MM-DD') as sent, facts from fretgone.public_records_case where reference = ${ref}`;
    if (!c) return [];
    const events = await db`select step, created_at from fretgone.funnel_event where flow = 'public_records' and ref = ${ref} order by id`;
    const first = events.findIndex((e) => FIRST[e.step]);
    const out = [{ at: c.sent, day: true, who: 'owner', did: FIRST[events[first]?.step] ?? 'request_sent', to: 'office', sure: events[first] && events[first].step !== 'date_set' ? 'mid' : 'soft' }];
    events.forEach((e, i) => {
      const known = i !== first && LATER[e.step];
      if (known) out.push({ at: iso(e.created_at), who: known[0], did: known[1], to: known[2], sure: known[3] });
    });
    if (c.facts?.wrote?.on) out.push({ at: String(c.facts.wrote.on), day: true, who: 'office', did: 'wrote_on_the_thread', to: 'owner', sure: 'mid' });
    return out;
  },
};
