// 向监管部门举报后的跟进（hazard_report 和它在 funnel_event 里的事，flow 是 report_hazard）。
// funnel_event 里 step='number' 有两种意思（我们问编号、他报编号），分不清，不写。
const iso = (d) => new Date(d).toISOString();

const STEP = {
  // 第一次之后又记 filed，是他改了举报日期。
  filed: ['owner', 'filing_date_corrected', 'us', 'soft'],
  answered: ['owner', 'said_office_answered', 'us', 'soft'],
  nothing: ['owner', 'said_no_answer', 'us', 'soft'],
  done: ['owner', 'asked_to_stop', 'us', 'soft'],
  fixed: ['owner', 'said_problem_fixed', 'us', 'soft'],
  answer: ['us', 'asked_about_answer', 'owner', 'hard'],
  check: ['us', 'check_in_sent', 'owner', 'hard'],
};

export const source = {
  name: 'hazard-report',
  async read(db, ref) {
    const [c] = await db`select kind, to_char(filed_on,'YYYY-MM-DD') as filed, to_char(due_on,'YYYY-MM-DD') as due from fretgone.hazard_report where reference = ${ref}`;
    if (!c) return [];
    // 可能是从抄送的信认的，也可能是他回 FILED 加日期。
    const out = [{ at: c.filed, day: true, who: 'owner', did: 'report_filed', to: 'office', facts: { kind: c.kind, answer_by: c.due }, sure: 'mid' }];
    let seen = false;
    for (const e of await db`select step, created_at from fretgone.funnel_event where flow = 'report_hazard' and ref = ${ref} order by id`) {
      if (e.step === 'filed' && !seen) { seen = true; continue; }
      const known = STEP[e.step];
      if (known) out.push({ at: iso(e.created_at), who: known[0], did: known[1], to: known[2], sure: known[3] });
    }
    return out;
  },
};
