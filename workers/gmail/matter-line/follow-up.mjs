// 让物业回话（follow_up_case、follow_up_call，加 funnel_event 里 follow_up 和 node 两种记录）。
// 电话只写拨了、什么时候结束、记下的结果代号；对方说了什么不带出来。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'follow-up',
  async read(db, ref) {
    const [c] = await db`select created_at, replied_at, direct from fretgone.follow_up_case where reference = ${ref}`;
    if (!c) return [];
    const events = await db`select step, created_at from fretgone.funnel_event where flow = 'follow_up' and ref = ${ref} order by id`;
    const out = [];
    for (const e of events) {
      const at = iso(e.created_at);
      if (e.step === 'owner_emailed_manager') out.push({ at, who: 'owner', did: 'request_sent', to: 'manager', sure: 'mid' });
      else if (e.step === 'manager_emailed') out.push({ at, who: 'us', did: 'request_sent_for_owner', to: 'manager', sure: 'hard' });
      else if (e.step === 'incomplete') out.push({ at, who: 'owner', did: 'request_started_incomplete', to: 'us', sure: 'mid' });
      else if (e.step === 'closed') out.push({ at, who: 'owner', did: 'said_done', to: 'us', sure: 'soft' });
      else if (e.step === 'manager_replied') out.push({ at, who: 'manager', did: 'reply_came', to: 'owner', sure: 'mid' });
    }
    if (c.replied_at && !events.some((e) => e.step === 'manager_replied')) out.push({ at: iso(c.replied_at), who: 'manager', did: 'reply_came', to: 'owner', sure: 'mid' });
    // 打不了电话时给业主跟进信的时间，只有节点计数里记着。
    const [letter] = await db`select created_at from fretgone.funnel_event where flow = 'node' and step = 'reached' and ref = ${ref} and detail = 'office/second-email' order by id limit 1`;
    if (letter) out.push({ at: iso(letter.created_at), who: 'us', did: 'follow_up_draft_sent', to: 'owner', sure: 'hard' });
    for (const k of await db`select call_sid, result, created_at, finished_at, owner_told_at from fretgone.follow_up_call where reference = ${ref} order by created_at`) {
      // 没拿到通话号的，没拨出去。
      if (!k.call_sid) continue;
      out.push({ at: iso(k.created_at), who: 'us', did: 'call_placed', to: 'manager', sure: 'hard' });
      if (k.finished_at) out.push({ at: iso(k.finished_at), who: 'us', did: 'call_ended', to: 'manager', facts: { heard: String(k.result ?? '').slice(0, 20) }, sure: 'mid' });
      if (k.owner_told_at) out.push({ at: iso(k.owner_told_at), who: 'us', did: 'call_result_sent', to: 'owner', sure: 'hard' });
    }
    return out;
  },
};
