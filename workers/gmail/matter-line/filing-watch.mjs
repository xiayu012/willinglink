// 网页对话里盯的日子（funnel_event flow='filing_watch'）和到日子问他的那句（outbox）。
// 这些记在浏览器名下，没有案号：只认“点出这封信的那段对话里、他说话那一刻记下的”。那段对话只有团队测试才存（path_run），
// 所以普通用户的盯日子现在接不到案号上，宁可少接，不把别的事接进来。
import { tappedFrom } from '../escalation.mjs';

const iso = (d) => new Date(d).toISOString();
const NEAR = 5 * 60_000;
const SAID = {
  mail_sent: ['owner', 'said_certified_mail_sent'],
  mail_signed: ['owner', 'said_certified_mail_signed'],
  court: ['owner', 'said_court_case_filed'],
  hearing_before: ['owner', 'said_hearing_date'],
  hearing_after: ['owner', 'said_hearing_date'],
  promise: ['owner', 'said_answer_promised'],
};

export const source = {
  name: 'filing-watch',
  async read(db, ref) {
    const tap = await tappedFrom(db, ref);
    if (!tap) return [];
    const key = `web:${tap.vid}`;
    const runs = await db`select steps from fretgone.path_run where conversation = ${key} order by id`;
    const spoke = (runs.find((r) => (r.steps ?? []).some((s) => s.case === ref))?.steps ?? []).filter((s) => s.t === 'user_said' && s.at).map((s) => Date.parse(s.at));
    if (!spoke.length) return [];
    const out = [];
    const told = new Set();
    for (const r of await db`select id, ref, detail, created_at from fretgone.funnel_event where flow = 'filing_watch' and step = ${key} order by id`) {
      if (!spoke.some((t) => Math.abs(t - Date.parse(iso(r.created_at))) <= NEAR)) continue;
      const w = JSON.parse(r.detail);
      const [who, did] = w.kind ? SAID[w.kind] ?? [] : ['owner', 'said_filed_with_office'];
      // 开庭的日子记了前后两条，只说一次。
      const once = `${did}:${w.date ?? w.filed}`;
      if (did && !told.has(once)) {
        told.add(once);
        const day = w.date ?? w.filed;
        out.push({ at: iso(r.created_at), who, did, to: 'us', ...(day ? { facts: { day, ...(r.ref === 'moved' ? { replaced: true } : {}) } } : {}), sure: 'soft' });
      }
      const [sent] = await db`select tried, sent_at, replied_at from fretgone.outbox where person_key = ${key} and event = ${`filing_watch:${r.id}`}`;
      (sent?.sent_at ?? []).forEach((at, i) => out.push({ at: iso(at), who: 'us', did: 'date_reminder_sent', to: 'owner', facts: { channel: String(sent.tried?.[i] ?? '').split(':')[0] }, sure: 'hard' }));
      if (sent?.replied_at) out.push({ at: iso(sent.replied_at), who: 'owner', did: 'spoke_after_notice', to: 'us', sure: 'soft' });
    }
    return out;
  },
};
