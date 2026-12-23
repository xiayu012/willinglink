import "server-only";

import { formatWhen, votingState } from "@/lib/fretgone/board-meeting/rules";
import { withDb } from "@/lib/fretgone/violation/store";
import { ownerNotice, recordSections, who } from "@/workers/gmail/board-consent.mjs";
import { consentRule, KINDS, mustMeet, needText } from "@/workers/gmail/board-consent-states.mjs";
import { load } from "./actions";

type Answer = { item_id: string; person_id: string; phase: "sign" | "vote"; answer: string; signed_name: string; at: Date };
export type Section = { title: string; lead: string[]; items: { n: number; text: string; result: string; rows: { name: string; answer: string; at: string }[] }[] };

/** 一位董事打开自己的链接看到的一切。董事之间互相看得到谁签了、签了什么。 */
export async function loadConsent(key: string) {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) return null;
    const { c, me, people, items } = x;
    if (c.stage === "draft" && !me.starter) return null;
    const rule = consentRule(c.state, c.kind, c.bylaws_allow);
    const answers = await sql<Answer[]>`select a.item_id, a.person_id, a.phase, a.answer, a.signed_name, a.at from fretgone.board_consent_answer a join fretgone.board_consent_item i on i.id=a.item_id where i.ref=${c.ref}`;
    const when = (d: Date) => formatWhen(new Date(d), c.tz);
    const mine = (id: string, phase: string) => answers.find((a) => a.item_id === id && a.person_id === me.id && a.phase === phase)?.answer || "";
    const sections = recordSections(c, people, items.map((i) => ({ ...i, decided_text: i.decided_at ? when(i.decided_at) : "" })), answers.map((a) => ({ ...a, at_text: when(a.at) }))) as Section[];
    return {
      hoa: c.hoa_name, stage: c.stage, starter: me.starter, name: me.name || "", count: people.length,
      mode: rule.mode as string, law: rule.law as string, tell: rule.tell as boolean, open: rule.open as boolean, need: needText(rule, people.length),
      signBy: c.sign_by_text, late: new Date(c.sign_by) <= new Date(), when: c.when_text, meetUrl: c.meet_url, phone: c.phone, voting: votingState(new Date(c.meet_at)),
      items: items.map((i) => ({
        id: i.id, n: i.n, text: i.text, kind: (KINDS as Record<string, string>)[i.kind], status: i.status,
        why: i.why || (c.stage === "draft" ? mustMeet(rule, i.kind) : ""), signed: mine(i.id, "sign"), voted: mine(i.id, "vote"),
      })),
      people: people.map((p) => {
        const phase = c.stage === "meeting" || (c.stage === "done" && !answers.some((a) => a.phase === "sign")) ? "vote" : "sign";
        const got = answers.filter((a) => a.person_id === p.id && a.phase === phase);
        return { id: p.id, name: who(p), me: p.id === me.id, starter: p.starter, answered: got.length > 0, at: got.length ? when(got[0].at) : "", everSigned: answers.some((a) => a.person_id === p.id) };
      }),
      ownerNotice: items.some((i) => ["signed", "meeting", "approved", "rejected"].includes(i.status)) && c.stage !== "cancelled" ? ownerNotice(c, items) : "",
      sections, printed: when(new Date()),
    };
  });
}
export type View = NonNullable<Awaited<ReturnType<typeof loadConsent>>>;
