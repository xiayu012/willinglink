// 团队测试开关（2026-12-24 电脑串派：十个回答没有一封草稿，“只说不办”）：回话定稿后，由代码把购物车第一样带信的功能
// 按已知事实拼成草稿。只有带 team 标记、test 和 autodraft 的请求走这里（route.ts），真用户不变。回话文字不动。
import { draftLetter, type BrainState } from "./brain";
import { gateway } from "./gateway";
import { fillDetail, fillFields, stateFor, wired } from "./wiring";
import { manifestById } from "@/lib/fretgone/features/registry";

type Reply = { offers?: { id: string }[]; drafts: BrainState["drafts"]; state: BrainState; steps: string[]; usd: number };

export async function autodraft(reply: Reply, channel: "web" | "email" | "sms", { call = gateway } = {}): Promise<void> {
  const said = reply.state.messages.filter((m) => m.role === "user").map((m) => String(m.content ?? "")).join("\n");
  let cards: { matter?: string }[] = [];
  try {
    cards = JSON.parse(reply.steps.find((s) => s.startsWith("card:"))?.slice(5) ?? "[]");
  } catch {}
  for (const { id } of (reply.offers ?? []).slice(0, 3)) {
    // 回话时已经写好的不重写。
    if (reply.state.drafts.some((d) => d.id === id && d.body)) return void reply.steps.push(`autodraft:${id}|already`);
    const second = await fillDetail(said, cards.map((c) => String(c.matter)), { call });
    const done = wired(id, { ...(cards[0] as Record<string, string> | undefined), ...second.detail });
    const more = await fillFields(said, id, done, { call });
    reply.usd += second.usd + more.usd;
    const state = stateFor(said, cards);
    // 在副本上起草：没有信的功能（拍照记录这类）不留空草稿，看下一样。
    const box: BrainState = { ...reply.state, drafts: [...reply.state.drafts] };
    const got = draftLetter(box, id, { ...more.fields, ...done, ...(state ? { state } : {}) }, channel) as { error?: string };
    const draft = box.drafts.at(-1);
    if (got.error || !draft || (!draft.body && !manifestById(draft.id))) continue;
    reply.state.drafts = box.drafts;
    reply.drafts = box.drafts;
    // draft_letter: 那一步让邮件渠道和记录照“这一轮写的信”处理。
    reply.steps.push(`draft_letter:${draft.id}`, `autodraft:${draft.id}|${draft.body ? "letter" : "blank"}|${draft.missing.join("+")}`);
    return;
  }
  reply.steps.push("autodraft:none");
}
