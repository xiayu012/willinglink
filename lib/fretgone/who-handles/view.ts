import "server-only";

import { formatWhen } from "@/lib/fretgone/board-meeting/rules";
import { withDb } from "@/lib/fretgone/violation/store";
import { dayText, inviteMail } from "@/workers/gmail/who-handles.mjs";
import { label, linesOf } from "@/workers/gmail/who-handles-lines.mjs";
import { load } from "./actions";

/** 一个人打开自己的链接看到的一切。每个人的回答大家都看得到；邮箱只给发起人看。 */
export async function loadWho(key: string) {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) return null;
    const { c, me, people, items, answers } = x;
    const starter = people.find((p) => p.starter) ?? me;
    const mails = await sql<{ person_id: string; at: Date; status: string }[]>`select distinct on (person_id) person_id, at, status from fretgone.who_mail where ref=${c.ref} order by person_id, id`;
    const base = {
      place: c.place, background: c.background, stage: c.stage, from: label(starter), me: { id: me.id, starter: me.starter, part: me.part, label: label(me) },
      due: dayText(c.stage === "follow" && c.follow_at ? c.follow_at : c.reply_at, c.tz),
      people: people.map((p) => ({ id: p.id, label: label(p) })),
      lines: linesOf(items, people, answers).map((l) => { const a = answers.find((y) => y.item_id === l.id && y.person_id === me.id); return { ...l, my: a ? { mine: a.mine, note: a.note, by: a.by_date ?? "" } : null }; }),
      // 打印的那一份：问了谁、哪天问的、各自哪天答的。
      asked: people.filter((p) => !p.starter).map((p) => {
        const m = mails.find((y) => y.person_id === p.id);
        const last = answers.filter((a) => a.person_id === p.id).map((a) => new Date(a.at).getTime()).sort((a, b) => b - a)[0];
        return { label: label(p), asked: m && m.status === "sent" ? formatWhen(new Date(m.at), c.tz) : "", answered: last ? formatWhen(new Date(last), c.tz) : "" };
      }),
      printed: formatWhen(new Date(), c.tz),
    };
    if (!me.starter) return { ...base, role: "party" as const };
    const other = people.find((p) => !p.starter);
    const bad = new Set((await sql<{ person_id: string }[]>`select distinct person_id from fretgone.who_mail where ref=${c.ref} and status in ('failed', 'unsure')`).map((r) => r.person_id));
    return {
      ...base, role: "starter" as const,
      contacts: people.filter((p) => !p.starter).map((p) => ({ id: p.id, label: label(p), email: p.email, answered: answers.some((a) => a.person_id === p.id), bad: bad.has(p.id) })),
      draft: c.stage === "draft" ? {
        others: people.filter((p) => !p.starter).map((p) => ({ part: p.part, name: p.name ?? "", email: p.email })),
        items: items.map((i) => ({ text: i.text, who: i.suggest ? people.filter((p) => !p.starter).findIndex((p) => p.id === i.suggest) : null })),
        replyAt: new Date(c.reply_at).toISOString(),
        // 链接换成占位：预览里不能带别人的链接，点进去就能替他答。
        preview: other ? inviteMail(c, other, people, items).body.replace(/https?:\/\/\S+$/, "[a private link for each person]") : "",
      } : null,
    };
  });
}
export type View = NonNullable<Awaited<ReturnType<typeof loadWho>>>;
export type StarterView = Extract<View, { role: "starter" }>;
