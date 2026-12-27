// 紧急维修的小手（2026-12-27）：把页面那封给董事的信交给网站 AI，放进卷宗，走 send_letter 寄。
// 填的只能是他自己说过的话：AI 报上来的对不上原话就丢掉，再用代码从原话里认一遍。
import { boardLetter, boardSubject, repairFacts, type RepairFacts } from "@/lib/fretgone/emergency/board-letter";

export const TOOL = {
  name: "repair_board_letter",
  description: "The letter asking a board to let our AI send the repair company when an owner reports an emergency. Use it when they want their board to set that up.",
  parameters: { type: "object", properties: { community: { type: "string" }, company: { type: "string", description: "repair company" }, limit: { type: "string", description: "most one repair may cost, in dollars" }, their_name: { type: "string" } } },
} as const;

export function run(args: Record<string, unknown>, said: string): Record<string, unknown> {
  const flat = (t: unknown) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const heard = flat(said.slice(-20_000)) && said.replace(/\s+/g, " ").toLowerCase();
  const mine = (v: unknown) => { const t = flat(v); return t && heard && heard.includes(t.toLowerCase()) ? t : undefined; };
  const found = repairFacts(said);
  const amount = flat(args.limit).replace(/[^\d.]/g, "").replace(/\..*$/, "");
  const facts: RepairFacts = {
    community: mine(args.community) ?? found.community,
    company: mine(args.company) ?? found.company,
    cap: amount && new RegExp(`(?<!\\d)${amount}(?!\\d)`).test(said.replace(/(\d),(?=\d)/g, "$1")) ? amount : found.cap,
    name: mine(args.their_name),
  };
  return { subject: boardSubject(facts.community), letter: boardLetter(facts), note: "A reply from the board reaches them and turns nothing on. To turn it on they send the letter on the emergency repairs page from their own email." };
}
