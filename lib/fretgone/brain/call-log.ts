// 一回合里每次叫模型、叫工具都记一笔（jimmy 2026-12-28）：递进去什么、出来什么、多久、多少钱。答得不好时看得出是哪一步坏的。
// 只在内存里攒，回话发完以后一次写进 fretgone.ai_call（scripts/show-turn.mjs 看）。记不成就算了，绝不影响回话。FRETGONE_CALL_LOG=0 关。
// 里面是访客写的家里事：邮箱、电话、门牌号抹掉，照片不记，不进服务器日志，没有页面和接口给看。
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomUUID } from "node:crypto";
import postgres from "postgres";
import { scrub } from "@/workers/gmail/brain.mjs";

/** 留几天；写新的时候顺手删旧的，一次最多删这么多行。 */
const KEEP_DAYS = 30, MOST_DELETED = 1000;
/** 一格最多多少字、一回合最多多少步。 */
const MOST = 20_000, MOST_ROWS = 300;

type Message = { role: string; content: unknown; images?: string[]; tool_calls?: { function: { name: string; arguments: string } }[] };
type Asked = { messages: Message[]; system?: string; note?: string; tools?: unknown[] };
type Got = { content?: string | null; tool_calls?: Message["tool_calls"]; thought?: string; usd?: number; error?: string };
type Row = { at: number; kind: "model" | "tool"; name: string; why?: string; asked?: Asked; body?: string; args?: unknown; out?: unknown; got?: Got; reply?: string; ms?: number; usd?: number; error?: string };
type Turn = { rows: Row[]; late: Promise<unknown>[]; /** 正在哪个工具里。 */ tool?: string };
type Sql = ReturnType<typeof postgres>;

const store = new AsyncLocalStorage<Turn>();
const hash = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const says = (e: unknown) => (e instanceof Error ? e.message || e.name : String(e)).slice(0, 300);
const json = (x: unknown) => (typeof x === "string" ? x : (JSON.stringify(x) ?? ""));

function add(row: Omit<Row, "at">): Row | undefined {
  const turn = store.getStore();
  if (!turn || turn.rows.length >= MOST_ROWS) return undefined;
  const made: Row = { ...row, at: Date.now(), why: row.why ?? turn.tool };
  turn.rows.push(made);
  return made;
}

/** 叫一次模型（gateway.ts、engine.ts）。返回的那个在答完或没成时叫一次。 */
export function noteModel({ name, why, ...asked }: Asked & { name: string; why?: string }): (got: Got) => void {
  const row = add({ kind: "model", name, why, asked: { ...asked, messages: [...asked.messages] } });
  return (got) => { if (row) Object.assign(row, { got, ms: Date.now() - row.at, usd: got.usd, error: got.error }); };
}

/** 不走 gateway.ts、自己叫网关的几处（是非题、搜索、向量、抄文件）：把 fetch 包一层。没在记的时候就是原来的 fetch。 */
export const noted = (request: typeof fetch): typeof fetch => async (url, init) => {
  const turn = store.getStore(), row = add({ kind: "model", name: "", body: typeof init?.body === "string" ? init.body : "" });
  if (!turn || !row) return request(url, init);
  const vectors = String(url).endsWith("/embeddings");
  try {
    const res = await request(url, init);
    row.ms = Date.now() - row.at;
    if (!res.ok) row.error = `status ${res.status}`;
    if (typeof res.clone === "function") turn.late.push(res.clone().text().then((t) => {
      row.ms = Date.now() - row.at;
      const usd = /"cost":\s*"?([\d.]+(?:e-?\d+)?)/i.exec(t)?.[1];
      if (usd) row.usd = Number(usd);
      // 向量是几万个数字，不留。
      row.reply = vectors && res.ok ? "[vectors]" : t;
    }).catch((e) => { row.error ??= says(e); }));
    return res;
  } catch (e) {
    Object.assign(row, { ms: Date.now() - row.at, error: says(e) });
    throw e;
  }
};

/** 办一次工具。聊天那条路在外面已经记了一笔的，里面同名的不再记。 */
export async function noteTool<T>(name: string, args: unknown, run: () => Promise<T>): Promise<T> {
  const turn = store.getStore();
  if (!turn || turn.tool === name) return run();
  const row = add({ kind: "tool", name, args });
  if (!row) return run();
  try {
    const out = await store.run({ ...turn, tool: name }, run);
    row.out = out;
    const bad = typeof out === "string" ? /^\{"error":"((?:[^"\\]|\\.)*)"/.exec(out)?.[1] : (out as { error?: unknown } | undefined)?.error;
    if (bad) row.error = json(bad);
    return out;
  } catch (e) {
    row.error = says(e);
    throw e;
  } finally {
    row.ms = Date.now() - row.at;
  }
}

const size = (base64: string) => `${Math.round((base64.length * 0.75) / 1024)} KB`;
const DATA_URL = /data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)/g;
const picture = (url: string) => (url.startsWith("data:") ? url.replace(DATA_URL, (_, type, data) => `[picture, ${type}, ${size(data)}]`) : "[picture]");
/** 存进去之前：照片换成一句、联系方式抹掉、太长的截断并写明。分行照留（scrub 会把换行并掉）。 */
export function safe(text: string): string {
  const bare = text.replace(DATA_URL, (url) => picture(url)), long = bare.length > MOST;
  // 数据库不收的字：空字节、半个表情。
  const clean = bare.slice(0, MOST + 200).replace(/\u0000|\p{Surrogate}/gu, "").split("\n").map((l) => (l.trim() ? scrub(l) : "")).join("\n");
  // 截断处可能正好是半个邮箱，多去掉一点。
  return long ? `${clean.slice(0, Math.min(MOST, clean.length - 100))}\n[cut, ${bare.length} characters in all]` : clean;
}

const callsOf = (calls: Message["tool_calls"]) => (calls ?? []).map((c) => `-> ${c.function.name} ${c.function.arguments}`);
const wordsOf = (content: unknown): string => typeof content === "string" ? content : !Array.isArray(content) ? "" : content.map((p: { text?: string; image_url?: { url?: string }; file?: { media_type?: string; data?: string } }) =>
  p.text ?? (p.image_url ? picture(String(p.image_url.url ?? "")) : p.file ? `[file, ${p.file.media_type}, ${size(p.file.data ?? "")}]` : "")).join("\n");
const shown = (m: Message) => [`${m.role}: ${wordsOf(m.content)}`, ...(m.images ?? []).map(picture), ...callsOf(m.tool_calls)].join("\n");

/** 攒下的一回合变成要存的行。每一步只写这一步新递进去的：以前回合的只记几条多少字，这一回合出现过的不再抄。 */
function rowsOf(rows: Row[]) {
  const texts = new Map<string, string>(), seen = new Set<string>(), found = new Map<string, number>();
  const fix = (x: unknown) => { const t = json(x); if (!t || t === "[]") return []; const h = hash(t); texts.set(h, safe(t)); return [h]; };
  const inputOf = ({ messages, note }: Asked) => {
    const key = (m: Message) => hash(json([m.role, m.content, m.tool_calls]));
    const going = messages.length > 0 && seen.has(key(messages[0])), from = going ? 0 : messages.findLastIndex((m) => m.role === "user");
    const old = messages.slice(0, Math.max(0, from)), lines: string[] = [];
    if (old.length) lines.push(`[${old.length} earlier messages, ${old.reduce((n, m) => n + shown(m).length, 0)} characters]`);
    for (const m of messages.slice(old.length)) {
      // 它自己说过的，是前面某一步的 output。
      if (seen.has(key(m)) || (going && m.role === "assistant")) continue;
      const step = m.role === "tool" ? found.get(hash(wordsOf(m.content))) : undefined;
      lines.push(step ? `tool: [what step ${step} gave back]` : shown(m));
    }
    for (const m of messages) seen.add(key(m));
    if (!lines.length) lines.push("[nothing new, asked again]");
    return [...(note ? [`[${note}]`] : []), ...lines].join("\n\n");
  };
  const list = rows.map((r, i) => {
    let { name } = r, input = "", output = "", fixed: string[] = [];
    if (r.kind === "tool") {
      input = json(r.args);
      output = json(r.out);
      if (output.length > 200) found.set(hash(output), i + 1);
    } else if (r.asked) {
      fixed = [...fix(r.asked.system ?? ""), ...fix(r.asked.tools ?? [])];
      input = inputOf(r.asked);
      output = [r.got?.content, ...callsOf(r.got?.tool_calls), r.got?.thought && `[thinking]\n${r.got.thought}`].filter(Boolean).join("\n");
    } else {
      const b = JSON.parse(r.body || "{}") as { model?: string; input?: unknown; messages?: Message[]; questions?: { instructions?: string }[] };
      name = b.model ?? "";
      // 一整页切成几十段去算向量：只记几段多少字。
      input = b.messages ? b.messages.map(shown).join("\n\n") : Array.isArray(b.input) && b.input.length > 3 ? `[${b.input.length} texts, ${json(b.input).length} characters]` : [...[b.input ?? []].flat().map(String), ...(b.questions ?? []).map((q, n) => `${n + 1}. ${q.instructions}`)].join("\n\n");
      output = r.reply ?? "";
      try {
        const got = JSON.parse(output) as { answers?: { probability?: number }[]; choices?: { message?: { content?: string } }[] };
        output = got.answers ? got.answers.map((a, n) => `${n + 1}. ${a.probability}`).join("\n") : (got.choices?.[0]?.message?.content ?? output);
      } catch {}
    }
    const error = r.error ?? (r.ms === undefined ? "not finished" : "");
    return { at: new Date(r.at).toISOString(), step: i + 1, kind: r.kind, name, why: r.why ?? null, fixed: fixed.join(" ") || null, input: safe(input), output: safe(output), ms: r.ms ?? null, usd: Number.isFinite(r.usd) ? r.usd : null, error: error ? safe(error) : null };
  });
  return { list, texts: [...texts].map(([h, body]) => ({ hash: h, body })) };
}

/** 一次请求一个：run 里面叫的都记下，mark 说是哪段对话的第几回合，save 在回话发完以后叫。 */
export function callLog({ test = false, sql }: { test?: boolean; sql?: Sql } = {}) {
  const on = process.env.FRETGONE_CALL_LOG !== "0", turn: Turn = { rows: [], late: [] };
  let cid = `none-${randomUUID().slice(0, 8)}`, nth = 1;
  return {
    run: <T>(fn: () => T): T => (on ? store.run(turn, fn) : fn()),
    mark: (id: string | undefined, n: number) => { cid = id || cid; nth = n; },
    async save() {
      const url = process.env.POSTGRES_URL?.trim();
      if (!on || !turn.rows.length || (!sql && !url)) return;
      let db = sql;
      try {
        await Promise.allSettled(turn.late);
        const { list, texts } = rowsOf(turn.rows);
        db ??= postgres(url!, { max: 1, idle_timeout: 5, connect_timeout: 10 });
        await db`with t as (
            insert into fretgone.ai_call_text (hash, body) select hash, body from jsonb_to_recordset(${JSON.stringify(texts)}::text::jsonb) as x(hash text, body text)
            on conflict (hash) do update set seen_at = now())
          insert into fretgone.ai_call (at, cid, turn, step, kind, name, why, fixed, input, output, ms, usd, error, test)
          select at, ${cid}::text, ${nth}::int, step, kind, name, why, fixed, input, output, ms, usd, error, ${test}::boolean
          from jsonb_to_recordset(${JSON.stringify(list)}::text::jsonb) as x(at timestamptz, step int, kind text, name text, why text, fixed text, input text, output text, ms int, usd numeric, error text)`;
        await db`with old as (delete from fretgone.ai_call_text where hash in (select hash from fretgone.ai_call_text where seen_at < now() - ${KEEP_DAYS}::int * interval '1 day' limit ${MOST_DELETED}))
          delete from fretgone.ai_call where id in (select id from fretgone.ai_call where at < now() - ${KEEP_DAYS}::int * interval '1 day' order by at limit ${MOST_DELETED})`;
      } catch (e) {
        // 只写错误代号：错误原文里可能带着他的话。
        console.warn("call log not saved", (e as { code?: string })?.code ?? (e instanceof Error ? e.name : "unknown"));
      } finally {
        if (!sql) await db?.end().catch(() => {});
      }
    },
  };
}
