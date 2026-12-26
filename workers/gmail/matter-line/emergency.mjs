// 自管董事会的紧急维修：报修单（emergency_report）、先发的短信（emergency_alert）和我们的 AI 打出的电话（emergency_call）。案号是值班方案的编号，一张单一个 number。
// 接不上的（没有当时时间或认不出是谁）：董事之间转的话、供应商回的话、结案是哪一方回的。
const iso = (d) => new Date(d).toISOString();
/** 派工和改问别家没有单独的时间栏，在 funnel_event 里，detail 是单号。 */
const ASKED = { dispatched: 'vendor_asked', asked_all: 'all_vendors_asked', vendor_declined: 'vendor_declined' };

export const source = {
  name: 'emergency',
  async read(db, ref) {
    const out = [];
    const reports = await db`select number, created_at, confirmed_at, confirmed_via, taken_at, escalated_at, closed_at, owner_told_at, cost::float as cost from fretgone.emergency_report where reference = ${ref} order by number`;
    for (const r of reports) {
      const add = (at, step) => at && out.push({ at: iso(at), ...step, facts: { report: r.number, ...step.facts } });
      add(r.created_at, { who: 'owner', did: 'repair_reported', to: 'us', sure: 'soft' });
      // 电话里按键是本人点的；短信和邮件是从来信里认的。
      add(r.confirmed_at, { who: 'other', did: 'vendor_accepted', facts: { via: r.confirmed_via || 'email' }, sure: r.confirmed_via === 'phone' ? 'hard' : 'mid' });
      add(r.taken_at, { who: 'board', did: 'director_took_it', sure: 'mid' });
      add(r.escalated_at, { who: 'us', did: 'no_answer_passed_on', to: 'board', sure: 'hard' });
      add(r.owner_told_at, { who: 'us', did: 'owner_told', to: 'owner', sure: 'hard' });
      add(r.closed_at, { who: 'unknown', did: 'marked_done', ...(r.cost == null ? {} : { facts: { cost: Number(r.cost) } }), sure: 'soft' });
    }
    if (!reports.length) return out;
    const asked = await db`select step, detail, created_at from fretgone.funnel_event where flow = 'emergency_report' and ref = ${ref} order by id`;
    for (const e of asked) {
      if (!ASKED[e.step] || !/^\d+$/.test(e.detail ?? '')) continue;
      out.push({ at: iso(e.created_at), who: e.step === 'vendor_declined' ? 'other' : 'us', did: ASKED[e.step], to: e.step === 'vendor_declined' ? 'us' : 'other', facts: { report: Number(e.detail) }, sure: e.step === 'vendor_declined' ? 'mid' : 'hard' });
    }
    // 打电话前先发的短信。打没打、回了什么看下面的电话和报修单。
    const texts = await db`select report_number, role, texted_at from fretgone.emergency_alert where plan_ref = ${ref} order by texted_at`;
    for (const t of texts) out.push({ at: iso(t.texted_at), who: 'us', did: 'text_sent', to: t.role === 'vendor' ? 'other' : 'board', facts: { report: t.report_number, role: String(t.role) }, sure: 'hard' });
    const calls = await db`select report_number, role, status, result, created_at, finished_at from fretgone.emergency_call where plan_ref = ${ref} order by created_at`;
    for (const c of calls) {
      const to = c.role === 'vendor' ? 'other' : 'board';
      const facts = { report: c.report_number, role: String(c.role) };
      // 没打出去的，result 里是报错原文，不带。
      if (c.status === 'failed') out.push({ at: iso(c.created_at), who: 'us', did: 'call_not_placed', to, facts, sure: 'hard' });
      else {
        out.push({ at: iso(c.created_at), who: 'us', did: 'call_placed', to, facts, sure: 'hard' });
        const result = /^[a-z][a-z _-]{0,30}$/.test(c.result ?? '') ? { result: c.result } : {};
        if (c.finished_at) out.push({ at: iso(c.finished_at), who: 'us', did: 'call_ended', to, facts: { ...facts, ...result }, sure: 'hard' });
      }
    }
    return out;
  },
};
