// 替他寄的是哪一封（2026-12-28）：一段对话里有几封信时，说“寄出去”要说得清是哪封；一封都没有时当场退回，不许答应了没下文。
import type { ModelMessage } from "ai";
import { latest, type Letter, lettersWritten, sameLetter } from "../letter-boxes";
import { MOST_LETTER } from "../own-letter";
import type { SendAsk } from "./connect";

const flat = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const named = (x: Letter) => (x.to ? `${x.subject} (to ${x.to})` : x.subject);

/** 一回合用一个。past 是这一回以前的来往。 */
export function sending(past: ModelMessage[]) {
  const old = lettersWritten(past), now: Letter[] = [], asked = new Map<string, SendAsk>();
  /** 他要寄的那封后来又重写了一遍：寄重写的。 */
  const final = (id: string) => { const x = now.find((y) => y.id === id); return x ? now.findLast((y) => sameLetter(x, y))!.id : id; };
  return {
    /** 收下一封信；太长的退回去让它改短，不悄悄截掉落款。 */
    wrote(id: string, args: Record<string, unknown>, ok: string): string {
      const long = String(args.text ?? "").length;
      if (long > MOST_LETTER) return JSON.stringify({ error: `not shown: the letter is ${long} characters, the most is ${MOST_LETTER}` });
      now.push({ id, to: String(args.to ?? ""), subject: String(args.subject ?? ""), text: String(args.text ?? "") });
      return ok;
    },
    /** out 是核对过地址的结果；ready 是这一回照表出的那封。 */
    async send(args: Record<string, unknown>, out: unknown, ready = ""): Promise<unknown> {
      const ask = (out as { ready?: SendAsk } | undefined)?.ready;
      if (!ask) return out;
      // 同一步里先叫寄、后写信的：等那封也收下。
      await new Promise((go) => setTimeout(go, 0));
      const all = latest([...old, ...now, ...(ready ? [{ id: "", to: "", subject: /^Subject:[ \t]*([^\n]*)/.exec(ready)?.[1] ?? "", text: ready }] : [])]).filter((x) => x.text.trim());
      if (!all.length) return { sent: false, error: "there is no letter yet: write it with write_letter first" };
      const want = flat(args.letter), same = all.filter((x) => want && (flat(x.subject) === want || flat(named(x)) === want)), hit = same.length ? same : all.filter((x) => want && flat(named(x)).includes(want));
      const one = all.length === 1 ? all[0] : hit.length === 1 ? hit[0] : undefined;
      if (!one) return { sent: false, error: "there is more than one letter: give the subject of the one that goes", letters: all.map(named) };
      asked.set(one.id, { ...ask, letter: one.id });
      return out;
    },
    asks(): SendAsk | undefined {
      const [first, ...also] = [...new Map([...asked].map(([id, x]) => [final(id), { ...x, letter: final(id) }])).values()];
      return first && { ...first, ...(also.length ? { also } : {}) };
    },
    /** 以前写的、这一回要寄的：摆回信框里。 */
    again: (): Letter[] => old.filter((x) => asked.has(x.id)),
  };
}
