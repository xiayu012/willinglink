// 一次性（只在这个分支）：同样的帖子、同样的检索结果走新做法，和旧回话对比。
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { talk } from "../lib/fretgone/brain/brain";
import { chatTurn } from "../lib/fretgone/brain/chat-road";
import { gateway } from "../lib/fretgone/brain/gateway";
import { ownerNotes, type Thread } from "../lib/fretgone/brain/owner-talk";
import { searchWeb } from "../lib/fretgone/brain/web";

const load = (f: string) => JSON.parse(readFileSync(`compare20/${f}`, "utf8"));
const posts = [...load("posts.json"), ...load("b-posts.json")] as { id: string; q: string }[];
const stage = [...load("stage1.json"), ...load("b-stage1.json")] as { id: string; ask: boolean; doorMs: number; groups: string[][]; wordsMs: number }[];
const threads = { ...load("threads.json"), ...load("b-threads.json") } as Record<string, Thread[]>;
const ids = load("one-ids.json") as string[];

async function main() {
  const out: { id: string }[] = existsSync("compare20/one-result.json") ? load("one-result.json") : [];
  for (const id of ids.length ? ids : Object.keys(threads)) {
    if (out.some((o) => o.id === id)) continue;
    const p = posts.find((x) => x.id === id)!, s = stage.find((x) => x.id === id)!;
    let webMs = 0, usd = 0, sonar = "", notes = 0;
    const call = (async (a: Parameters<typeof gateway>[0]) => {
      if (a.why === "door") return { message: { role: "assistant", content: '{"kind":"search"}' }, usd: 0 };
      if (a.why === "owner-talk") return { message: { role: "assistant", content: JSON.stringify({ groups: s.groups }) }, usd: 0 };
      return gateway(a);
    }) as typeof gateway;
    const web: typeof searchWeb = async (q, own, n) => { const t = Date.now(), r = await searchWeb(q, own, n); webMs = Date.now() - t; usd = r.usd; notes = n?.length ?? 0; sonar = (r.out as { found?: string }).found ?? ""; return r; };
    const stub = (async (_b: unknown, _s: string, o: { engine: (a: unknown) => Promise<{ text: string }> }) => { const r = await o.engine({ tools: [], use: async () => ({}) }); return { text: r.text, usd: 0, steps: [], state: { drafts: [], messages: [] } }; }) as unknown as typeof talk;
    try {
      const turn = await chatTurn(stub, undefined, p.q, p.q, { channel: "web" }, call, undefined, { web, talk: (c, q) => ownerNotes(c, q, async () => threads[id] ?? []) });
      out.push({ id, reply: turn.reply!.text, sources: turn.basis?.sources ?? [], sonar, notes, ms: s.doorMs + s.wordsMs + webMs, webMs, usd } as never);
    } catch (e) {
      out.push({ id, error: String(e).slice(0, 300), sonar } as never);
    }
    writeFileSync("compare20/one-result.json", JSON.stringify(out, null, 1));
  }
}
void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
