// 联名开特别会议、选举凑票（special_meeting*）：发起、签名、委托票，和收信程序记在 funnel_event 里的每一步。
// 会期、寄给董事会的日子是发起人自己报的；只在有“什么时候报的”时写。名字、邮箱、事项原文不带。
const iso = (d) => new Date(d).toISOString();

const STEPS = {
  invitation_emailed: ['us', 'invite_sent', 'owner', 'hard'],
  signature_withdrawn: ['owner', 'signature_withdrawn', undefined, 'mid'],
  threshold_reached: ['us', 'enough_signatures', 'owner', 'hard'],
  deadline_reminded: ['us', 'deadline_reminder_sent', 'owner', 'hard'],
  followup_emailed: ['us', 'followup_sent', 'owner', 'hard'],
  meeting_reminded: ['us', 'meeting_reminder_sent', 'owner', 'hard'],
  reply_sent: ['owner', 'said_sent_to_board', 'board', 'soft'],
  reply_meeting: ['owner', 'gave_meeting_date', 'us', 'soft'],
  reply_update: ['owner', 'changed_arrangements', 'us', 'soft'],
  reply_send: ['owner', 'asked_us_to_send', 'us', 'mid'],
  reply_done: ['owner', 'told_us_to_stop', 'us', 'mid'],
  reply_proxies: ['owner', 'said_proxy_rule', 'us', 'soft'],
  reply_proxy: ['owner', 'recorded_proxy', 'us', 'soft'],
  reply_undo: ['owner', 'took_back_record', 'us', 'soft'],
  ballot_mailed: ['owner', 'said_ballot_mailed', 'us', 'soft'],
};

export const source = {
  name: 'special-meeting',
  async read(db, ref) {
    const [p] = await db`select created_at, mode from fretgone.special_meeting_petition where reference = ${ref}`;
    if (!p) return [];
    const out = [{ at: iso(p.created_at), who: 'owner', did: 'petition_started', sure: 'hard' }];
    // paper: 开头的是发起人代记的纸面委托，不是本人签的。
    const signed = await db`select email like 'paper:%' as paper, plan, signed_at, to_char(proxy_on,'YYYY-MM-DD') as proxy_on, proxy_copy_at from fretgone.special_meeting_signature where reference = ${ref} order by signed_at`;
    for (const s of signed) {
      out.push({ at: iso(s.signed_at), who: 'owner', did: s.paper ? 'paper_entry_recorded' : 'signed', ...(s.plan ? { facts: { plan: s.plan } } : {}), sure: s.paper ? 'soft' : 'hard' });
      if (s.proxy_copy_at) out.push({ at: iso(s.proxy_copy_at), who: 'owner', did: 'proxy_copy_sent', sure: 'mid' });
      if (s.proxy_on) out.push({ at: s.proxy_on, day: true, who: 'owner', did: 'proxy_or_ballot_dated', sure: 'soft' });
    }
    const events = await db`select step, detail, created_at from fretgone.funnel_event where flow = 'special_meeting' and ref = ${ref} order by created_at`;
    for (const e of events) {
      const known = STEPS[e.step];
      if (!known) continue;
      const [who, did, to, sure] = known;
      const count = /^\d+$/.test(e.detail ?? '') ? Number(e.detail) : null;
      out.push({ at: iso(e.created_at), who, did, ...(to ? { to } : {}), ...(count === null ? {} : { facts: { count } }), sure });
      // 请愿和联名信：他回 SEND，程序当场替他投给董事会，投出去了才记这一步。
      if (e.step === 'reply_send' && p.mode !== 'election' && p.mode !== 'vote') out.push({ at: iso(e.created_at), who: 'us', did: 'delivered_to_board', to: 'board', sure: 'hard' });
    }
    return out;
  },
};
