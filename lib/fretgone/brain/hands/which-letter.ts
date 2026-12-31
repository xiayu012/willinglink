// 替他寄的是哪一封（2026-12-28）：一段对话里有几封信时，说“寄出去”要说得清是哪封；一封都没有时当场退回，不许答应了没下文。
import type { ModelMessage } from "ai";
import { latest, type Letter, lettersWritten, sameLetter, whole } from "../letter-boxes";
import { MOST_LETTER } from "../own-letter";
import { startedBy, THINGS } from "../things";
import type { SendAsk } from "./connect";

const flat = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const named = (x: Letter) => (x.to ? `${x.subject} (to ${x.to})` : x.subject);

/** 起草、改过以后都把整封给它看：还是草稿，他没看到（jimmy 2026-12-28：能在各样工具和思考之间来回走，别一次写死）。 */
const onDesk = (x: Letter) => `Still your draft. They get it below your reply, not inside it:\n\n${whole(x)}`;
const started = (x: Letter) => (x.starts && x.ref ? { starts: x.starts, ref: x.ref } : {});
/** 改的时候又写了一遍放链接的地方：还是换成同一个链接。 */
const again = (x: Letter, words: string) => { const by = x.ref && THINGS.find((t) => t.id === x.starts)?.letter; return by ? words.replaceAll(by.here, by.link(x.ref!)) : words; };
/** 一回合用一个。past 是这一回以前的来往。 */
export function sending(past: ModelMessage[]) {
  /** 以前写的、这一回改了标题的：原来那封由改过的顶掉。 */
  const gone = new Set<string>();
  let old = lettersWritten(past);
  const now: Letter[] = [], asked = new Map<string, SendAsk>();
  /** 他要寄的那封后来又重写了一遍：寄重写的。 */
  const final = (id: string) => { const x = now.find((y) => y.id === id); return x ? now.findLast((y) => sameLetter(x, y))!.id : id; };
  return {
    /** 收下一封信；太长的退回去让它改短，不悄悄截掉落款。 */
    wrote(id: string, args: Record<string, unknown>): string {
      const long = String(args.text ?? "").length;
      if (long > MOST_LETTER) return JSON.stringify({ error: `not kept: the letter is ${long} characters, the most is ${MOST_LETTER}` });
      now.push({ id, to: String(args.to ?? ""), subject: String(args.subject ?? ""), ...startedBy(args.starts, String(args.text ?? "")) });
      return onDesk(now.at(-1)!);
    },
    /** 改草稿里的一处。改的是以前回合写的那封：抄一份到桌上再改，原来那封被新的顶掉。 */
    changed(id: string, args: Record<string, unknown>): string {
      const want = flat(args.letter), all = latest([...old, ...now]), hit = all.filter((x) => flat(x.subject) === want), one = hit.length === 1 ? hit[0] : all.length === 1 ? all[0] : undefined;
      if (!one) return JSON.stringify({ error: all.length ? "give the subject of the letter to change" : "there is no letter yet: start it with write_letter", ...(all.length ? { letters: all.map(named) } : {}) });
      // 改的是标题那一行。
      const line = String(args.old_words ?? "").replace(/^\s*subject:\s*/i, "").trim(), from = line ? one.subject.toLowerCase().indexOf(line.toLowerCase()) : -1;
      if (from >= 0 && !one.text.includes(String(args.old_words))) {
        const subject = String(args.new_words ?? "").replace(/^subject:\s*/i, "").replace(/\s+/g, " ").trim();
        const next = `${one.subject.slice(0, from)}${subject}${one.subject.slice(from + line.length)}`.trim();
        if (!next) return JSON.stringify({ error: "a letter needs a subject" });
        const mine = now.includes(one) ? one : { ...started(one), id, to: one.to, subject: next, text: one.text };
        mine.subject = next;
        if (!now.includes(mine)) { now.push(mine); gone.add(one.id); old = old.filter((x) => x !== one); }
        return onDesk(mine);
      }
      const was = String(args.old_words ?? ""), at = was ? one.text.indexOf(was) : -1;
      if (at < 0 || one.text.indexOf(was, at + 1) >= 0) return JSON.stringify({ error: at < 0 ? "those words are not in the letter" : "those words are in the letter more than once: copy more around them", letter: whole(one) });
      const text = (one.text.slice(0, at) + again(one, String(args.new_words ?? "")) + one.text.slice(at + was.length)).replace(/\n{3,}/g, "\n\n");
      if (text.length > MOST_LETTER) return JSON.stringify({ error: `not changed: the letter would be ${text.length} characters, the most is ${MOST_LETTER}` });
      const mine = now.includes(one) ? one : { ...started(one), id, to: one.to, subject: one.subject, text };
      mine.text = text;
      if (!now.includes(mine)) now.push(mine);
      return onDesk(mine);
    },
    /** 这一回桌上的信，照现在的样子；重写过的只留后写的。 */
    drafts: (): Letter[] => latest(now),
    /** out 是核对过地址的结果。 */
    async send(args: Record<string, unknown>, out: unknown): Promise<unknown> {
      const ask = (out as { ready?: SendAsk } | undefined)?.ready;
      if (!ask) return out;
      // 同一步里先叫寄、后写信的：等那封也收下。
      await new Promise((go) => setTimeout(go, 0));
      const all = latest([...old, ...now]).filter((x) => x.text.trim());
      if (!all.length) return { sent: false, error: "there is no letter yet: write it with write_letter first" };
      const want = flat(args.letter), same = all.filter((x) => want && (flat(x.subject) === want || flat(named(x)) === want)), hit = same.length ? same : all.filter((x) => want && flat(named(x)).includes(want));
      const one = all.length === 1 ? all[0] : hit.length === 1 ? hit[0] : undefined;
      if (!one) return { sent: false, error: "there is more than one letter: give the subject of the one that goes", letters: all.map(named) };
      if (one.starts) return { sent: false, error: "this one starts only when they send it from their own mailbox" };
      asked.set(one.id, { ...ask, letter: one.id });
      return out;
    },
    asks(): SendAsk | undefined {
      const [first, ...also] = [...new Map([...asked].map(([id, x]) => [final(id), { ...x, letter: final(id) }])).values()];
      return first && { ...first, ...(also.length ? { also } : {}) };
    },
    /** 以前的来往，去掉被改了标题的那封。 */
    kept: (): ModelMessage[] => (!gone.size ? past : past.flatMap((m): ModelMessage[] => {
      if ((m.role !== "assistant" && m.role !== "tool") || typeof m.content === "string") return [m];
      const content = m.content.filter((p) => !("toolCallId" in p) || !gone.has(p.toolCallId));
      return content.length ? [{ ...m, content } as ModelMessage] : [];
    })),
    /** 以前写的、这一回要寄的：摆回信框里。 */
    again: (): Letter[] => old.filter((x) => asked.has(x.id)),
  };
}
