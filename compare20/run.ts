// 一次性（只在这个分支，不合并）：20 个常见帖子走网站“打听”这条路的同一套代码。
// 这台机器连不到网站库：头一趟过门口、问出检索词（stage1.json），帖子由会话照 findThreads 的查法取好放进 threads.json（原帖自己除外），第二趟走 chatTurn。
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { talk } from "../lib/fretgone/brain/brain";
import { chatTurn } from "../lib/fretgone/brain/chat-road";
import { atDoor } from "../lib/fretgone/brain/door";
import { gateway } from "../lib/fretgone/brain/gateway";
import { ownersSay, type Thread } from "../lib/fretgone/brain/owner-talk";
import { searchWeb } from "../lib/fretgone/brain/web";

type Post = { id: string; url: string; q: string };
type One = { id: string; ask: boolean; doorMs: number; doorUsd: number; groups: string[][]; wordsMs: number; wordsUsd: number };
const posts = JSON.parse(readFileSync("compare20/posts.json", "utf8")) as Post[];

async function first() {
  const out: One[] = existsSync("compare20/stage1.json") ? JSON.parse(readFileSync("compare20/stage1.json", "utf8")) : [];
  for (const p of posts.filter((x) => !out.some((o) => o.id === x.id))) {
    if (out.filter((x) => x.ask).length >= 20) break;
    let t = Date.now();
    const door = await atDoor(gateway, p.q);
    const one: One = { id: p.id, ask: door.ask, doorMs: Date.now() - t, doorUsd: door.usd, groups: [], wordsMs: 0, wordsUsd: 0 };
    if (door.ask) {
      t = Date.now();
      const got = await ownersSay(gateway, p.q, false, async (g) => { one.groups = g; one.wordsMs = Date.now() - t; return []; });
      one.wordsUsd = got.usd;
    }
    out.push(one);
  }
  writeFileSync("compare20/stage1.json", JSON.stringify(out));
}

async function second() {
  const stage = JSON.parse(readFileSync("compare20/stage1.json", "utf8")) as One[];
  const threads = JSON.parse(readFileSync("compare20/threads.json", "utf8")) as Record<string, Thread[]>;
  const out: unknown[] = [];
  // 改业主那段后只重跑最差和最好的几帖。
  for (const s of stage.filter((x) => ["16ge9go", "15mjjyl", "1rb1z5c", "155133k", "pabxo0", "zl32t7", "11b4ioc"].includes(x.id))) {
    const p = posts.find((x) => x.id === s.id)!;
    let webMs = 0, sumMs = 0, webUsd = 0, sumUsd = 0, sonar = "", raw = "";
    // 门口和检索词用头一趟的结果，帖子才对得上。
    const call = (async (a: Parameters<typeof gateway>[0]) => {
      if (a.why === "door") return { message: { role: "assistant", content: '{"kind":"search"}' }, usd: 0 };
      if (a.system.startsWith("Give English")) return { message: { role: "assistant", content: JSON.stringify({ groups: s.groups }) }, usd: 0 };
      const t = Date.now(), r = await gateway(a);
      sumMs = Date.now() - t; sumUsd = r?.usd ?? 0; raw = r?.message.content ?? "";
      return r;
    }) as typeof gateway;
    const web: typeof searchWeb = async (q, own) => { const t = Date.now(), r = await searchWeb(q, own); webMs = Date.now() - t; webUsd = r.usd; sonar = (r.out as { found?: string }).found ?? ""; return r; };
    // 只走门口那条短路：真 talk 在这里要连库，换成只叫一下 chat-road 交来的 engine。走到五步会因为没有可用工具而失败，记成 error。
    const stub = (async (_b: unknown, _s: string, o: { engine: (a: unknown) => Promise<{ text: string }> }) => { const r = await o.engine({ tools: [], use: async () => ({}) }); return { text: r.text, usd: 0, steps: [], state: { drafts: [], messages: [] } }; }) as unknown as typeof talk;
    try {
      const turn = await chatTurn(stub, undefined, p.q, p.q, { channel: "web" }, call, undefined, { web, talk: (c, q, zh) => ownersSay(c, q, zh, async () => threads[p.id] ?? []) });
      out.push({ id: p.id, reply: turn.reply!.text, sources: turn.basis?.sources ?? [], raw, sonar, door: s.doorMs, words: s.wordsMs, web: webMs, sum: sumMs, usd: s.doorUsd + s.wordsUsd + webUsd + sumUsd });
    } catch (e) {
      out.push({ id: p.id, error: String(e).slice(0, 300), sonar });
    }
  }
  writeFileSync("compare20/result.json", JSON.stringify(out, null, 1));
}

void (existsSync("compare20/threads.json") ? second() : first()).then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
// rerun after fixes
// final run on merged code
