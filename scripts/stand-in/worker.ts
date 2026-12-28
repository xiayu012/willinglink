// 常驻排队：从研究库的 standin_job 取一条、跑一条、写回回答记录。在 jimmy 电脑上起：
//   npx tsx scripts/stand-in/worker.ts --env D:\WillingLink\.env.local
// 停：Ctrl+C，或在起命令的目录放一个文件 stand-in.STOP。跑满 40 段或 6 小时自己停。
// 表里的话只当数据：只收平常话、帖子编号、对话编号、两个字母的州；跑哪份代码、用什么模型由起命令的人定。
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parse } from "dotenv";
import postgres from "postgres";

export const MOST_JOBS = 40, MOST_MS = 6 * 3600_000, TURN_MS = 30 * 60_000;
export type Job = { id: string; post_id: string | null; says: unknown; conversation: string | null; region: string | null };

/** 数据库里也有同样的限制；这里再查一遍，不合格的不跑。 */
export function checked(job: Job): Job & { says: string[] } {
  const bad = (why: string) => { throw new Error(`bad job: ${why}`); };
  const says = Array.isArray(job.says) && job.says.length <= 10 && job.says.every((s) => typeof s === "string" && s.trim() && s.length <= 4000) ? (job.says as string[]) : bad("says");
  if (job.post_id !== null && !/^[A-Za-z0-9_]{3,20}$/.test(job.post_id)) bad("post_id");
  if (job.conversation !== null && !/^[A-Za-z0-9_-]{1,40}$/.test(job.conversation)) bad("conversation");
  if (job.region !== null && !/^[A-Z]{2}$/.test(job.region)) bad("region");
  if (!job.post_id && !says.length) bad("nothing to say");
  return { ...job, says };
}

/** 写回表之前抹掉本机路径和环境里的值。 */
export function scrubber(secrets: string[], paths: string[]) {
  const hide = [...secrets.filter((s) => s.length >= 8), ...paths.filter((p) => p.length >= 4)].flatMap((s) => [s, JSON.stringify(s).slice(1, -1), s.replaceAll("\\", "/")]).sort((a, b) => b.length - a.length);
  const walk = (x: unknown): unknown => typeof x === "string" ? hide.reduce((t, s) => t.replaceAll(s, "[hidden]"), x.replaceAll("\u0000", "")) : Array.isArray(x) ? x.map(walk) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : x;
  return walk;
}

/** 一回合的回答记录：只挑这几样。 */
export function record(said: string, result: { seconds?: number; asked?: unknown[]; calls?: { name: string; arguments: unknown }[]; lines?: Record<string, unknown>[] }) {
  const done = [...(result.lines ?? [])].reverse().find((x) => x.t === "done") ?? {}, calls = result.calls ?? [];
  return {
    said, reply: done.text ?? "", letter: done.own ?? null, offers: done.offers ?? [], drafts: done.drafts ?? [], steps: done.steps ?? [], seconds: result.seconds, model_requests: result.asked?.length ?? 0,
    wanted: calls.filter((c) => c.name === "find_lever").map((c) => c.arguments), used: calls.map((c) => c.name),
  };
}

const arg = (name: string) => { const at = process.argv.indexOf(`--${name}`); return at >= 0 ? process.argv[at + 1] : undefined; };
const STOP = () => resolve("stand-in.STOP");

function turn(args: string[], env: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((done) => {
    // 直接起 node，不经过 shell：表里的话只在文件里，进不了命令行。
    const child = spawn(process.execPath, ["--import", "tsx", join(__dirname, "run.ts"), ...args], { env, stdio: "inherit" });
    const began = Date.now(), watch = setInterval(() => { if (existsSync(STOP()) || Date.now() - began > TURN_MS) child.kill(); }, 2000);
    child.on("close", (code) => { clearInterval(watch); done(code ?? 1); });
  });
}

async function main() {
  const envFile = arg("env") ?? ".env.local";
  const fromFile = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
  const env: NodeJS.ProcessEnv = { ...process.env, ...fromFile, STAND_IN_NO_WEB: "1", STAND_IN_ENV_KEYS: Object.keys(fromFile).join(",") };
  const url = env.POSTS_DB_URL;
  if (!url) throw new Error("缺 POSTS_DB_URL（研究库连接串）：放进环境变量或 --env 指的文件里");
  if (existsSync(STOP())) throw new Error(`有停止文件 ${STOP()}，删掉再起`);
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  const home = join(tmpdir(), "stand-in-queue");
  mkdirSync(home, { recursive: true });
  const clean = scrubber(Object.values(fromFile), [process.cwd(), tmpdir(), homedir()]);
  const save = (id: string, status: string, result: unknown) => sql`update standin_job set status = ${status}, result = ${sql.json(clean(result) as never)}, finished_at = now() where id = ${id}`;
  const began = Date.now();
  let taken = 0;
  console.log(`排队开始。停止文件：${STOP()}`);
  while (taken < MOST_JOBS && Date.now() - began < MOST_MS && !existsSync(STOP())) {
    const [row] = await sql<Job[]>`update standin_job set status = 'running', started_at = now() where id = (select id from standin_job where status = 'queued' order by id limit 1 for update skip locked) returning id, post_id, says, conversation, region`;
    if (!row) { await new Promise((r) => setTimeout(r, 15_000)); continue; }
    taken += 1;
    const turns: unknown[] = [];
    try {
      const job = checked(row);
      const says = [...job.says];
      if (job.post_id) {
        const [post] = await sql<{ title: string | null; body: string | null }[]>`select title, body from post where id = ${job.post_id}`;
        if (!post) throw new Error("no such post");
        says.unshift([post.title, post.body].filter(Boolean).join("\n\n"));
      }
      // 同一个对话编号接着上回说；对话内容只存在本机临时目录。
      let state = job.conversation ? join(home, `conversation-${job.conversation}.json`) : "";
      for (const [i, said] of says.entries()) {
        const out = join(home, `job-${job.id}-${i}-${Date.now()}`);
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, "said.txt"), said);
        const code = await turn(["--text-file", join(out, "said.txt"), "--out", out, "--answer", "cli", "--team", ...(state && existsSync(state) ? ["--state", state] : []), ...(job.region ? ["--region", job.region] : [])], env);
        if (code === 3) {
          await sql`update standin_job set status = 'queued', started_at = null where id = ${job.id}`;
          throw Object.assign(new Error("登录失效、用量到顶或余额不够，停"), { stop: true });
        }
        const file = join(out, "result.json");
        if (existsSync(file)) turns.push(record(said, JSON.parse(readFileSync(file, "utf8"))));
        if (code !== 0) throw new Error("turn failed");
        const next = join(out, "state.json");
        if (existsSync(next)) {
          if (job.conversation) writeFileSync(state, readFileSync(next));
          else state = next;
        }
      }
      await save(job.id, "done", { turns });
      console.log(`#${job.id} done`);
    } catch (e) {
      if ((e as { stop?: boolean }).stop) { console.error((e as Error).message); break; }
      console.error(`#${row.id}`, e);
      await save(row.id, "failed", { turns, error: e instanceof Error ? e.message : "failed" });
    }
  }
  console.log(`停了：这次跑了 ${taken} 段`);
  await sql.end();
}
if (process.argv[1]?.endsWith("worker.ts")) void main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
