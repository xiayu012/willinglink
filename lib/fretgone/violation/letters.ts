import "server-only";

import { addDays } from "@/workers/gmail/fine-dispute.mjs";
import { ledger, ownerLetter } from "@/workers/gmail/violation-case.mjs";
import { hearingRule } from "@/workers/gmail/violation-rules.mjs";
import type { Case, Decision, Letter, Money } from "./store";

/** 决定书里的日期从真正发出那天算起；草稿放了几天，付款日和起算日跟着走。 */
export function decisionOn(c: Case, m: Record<string, unknown>, today: string): Decision {
  const rule = hearingRule(c.state, c.kind);
  const amount = m.fine ? Number(m.amount) || 0 : 0;
  const per = String(m.per || "once");
  return {
    found: m.found === true, on: today, amount, per,
    startOn: per === "once" ? today : addDays(today, rule.dailyFrom + 1),
    payDue: addDays(today, rule.payDays),
    totalMax: rule.totalMax, maxDays: rule.dailyDays,
    ...(c.data.fixedOn ? { endOn: c.data.fixedOn } : {}),
  };
}

/** 一封草稿此刻的样子。董事改过的用他改的。 */
export function render(c: Case, l: Pick<Letter, "kind" | "meta" | "edited">, money: Money[], today: string): { subject: string; body: string; due?: string } {
  const account = ledger(c.data.decision, money, today);
  const meta = { ...l.meta, balance: account.balance, rows: account.rows, ...(l.kind === "decision" ? { decision: decisionOn(c, l.meta, today) } : {}) };
  const made = ownerLetter(l.kind, c, meta, today);
  return l.edited ? { ...made, body: l.edited } : made;
}
