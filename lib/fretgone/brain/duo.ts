import type { GatewayMessage } from "./gateway";
import { type ShelfRef, shelfSearch } from "./shelf";

// 第二个思考者（2026-12-22 jimmy：一个负责日常说话的方向，一个同时从 HOA 的规矩来想，最后合起来，从最关键处和用户聊）。
// 做法：同一份案卷、同一句新话，另一路只做一件事：这件事里对方每个行为“凭什么有效”，找出决定性的空缺。
// 两路之间只传一份很短的结构化清单（不是长文），再交给主回答合并，所以失真小；它不跟用户说话。
const BRIEF = `You are the second reader of one person's matter with their homeowners or condominium association. You do not talk to the person. Another assistant does, and will receive your brief before it answers.
Think only about rules and authority. From the case file, the new message and the passages of the person's own governing documents (if any), list each act or claim by the other side and ask: what rule or authority would make it valid, is that rule seen in the documents or the law we hold, who is supposed to decide it (the board acting as a body, a vote of owners, a court, an agency, a contract), and does it bind this person.
Answer in JSON only: {"acts":[{"act":"...","needs":"the rule or authority that would make it valid","status":"seen_supports_them|seen_against_them|not_seen","where":"which document or law would hold it"}],"decisive_gap":"the single missing fact or document that would settle the most important point, or empty","ask":"the one question to put to the person about it, in plain words, or empty","strongest_lever":"what the person can do that does not depend on the other side's goodwill, or empty"}
Quote document text only when it appears in the passages given. Never invent a rule. Use at most 6 acts.`;

export async function rulesBrief({ call, file, message, shelf }: { call: (a: { system: string; note: string; messages: GatewayMessage[]; tools: unknown[]; json?: boolean; timeout?: number; maxTokens?: number }) => Promise<{ message: GatewayMessage; usd: number } | null>; file: string; message: string; shelf?: ShelfRef }): Promise<{ text: string; usd: number }> {
  const held = shelf ? await shelfSearch(shelf, [message.slice(0, 600), file.slice(0, 600)]).catch(() => []) : [];
  const docs = shelf ? (held.length ? held.slice(0, 10).map((p) => `[${p.name}]\n${p.text}`).join("\n---\n") : "(attached documents: nothing close found)") : "(no governing documents attached yet)";
  const r = await call({ system: BRIEF, note: "", messages: [{ role: "user", content: `Case file:\n${file || "(empty)"}\n\nNew message from the person:\n${message.slice(0, 4000)}\n\nPassages of their own documents:\n${docs.slice(0, 12_000)}` }], tools: [], json: true, timeout: 25_000, maxTokens: 900 }).catch(() => null);
  const raw = String(r?.message.content ?? "");
  const j = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!j) return { text: "", usd: r?.usd ?? 0 };
  try { JSON.parse(j); } catch { return { text: "", usd: r?.usd ?? 0 }; }
  return { text: `Brief from the second reader (rules and authority; use it, check it against what the person told you, and fold the decisive gap into your one question when it matters most): ${j.slice(0, 2500)}`, usd: r?.usd ?? 0 };
}
