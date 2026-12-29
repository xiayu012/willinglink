// 母体：攒下来的一批帖子和以前跑过的记录，改了提示词以后挑几个重跑，跟以前那次并排看。不打分、不设过关线、不拦任何东西。
//   npx tsx scripts/stand-in/mother.ts --posts <编号,编号|all> --tag 改了什么 [--from decide] [--answer mail|cli] [--at-once 2] [--times 1]
//     [--turns N] [--dir 材料文件夹] [--env .env.local] [--against 以前的标签开头] [--work 目录]；--list 只列帖子。
// 材料（帖子、记录）放在仓库外面的文件夹里（--dir），仓库是公开的，里面的字一个都不许提交。用法见 README.md。
import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parse } from "dotenv";
import type { Answer } from "./model";

export const DEFAULT_DIR = "/mnt/project-files/mother";
const TURN_MS = 45 * 60_000;

export type Post = { region?: string | null; says: string[] };
export type Call = { name: string; arguments?: unknown };
export type Turn = { said: string; reply?: string; more?: string; steps?: Record<string, string> | null; raw?: Record<string, Answer[]>; errors?: string[]; calls?: Call[]; seconds?: number };
export type Run = { tag: string; at: string; turns: Turn[]; post?: string; version?: string; code?: string; answer?: string; from?: string; haiku?: boolean };
export type Mother = { posts: Record<string, Post>; runs: Record<string, Run[]>; frozen: Record<string, Record<string, Answer[]>>; dropped: string[] };

const read = <T>(file: string, or: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : or);
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).sort() : []);

/** tags.md 里写着放弃、叫停的那些改法：留着当记录，默认不拿来对照。返回标签开头。 */
export function droppedTags(notes: string): string[] {
  const out = new Set<string>();
  for (const line of notes.split("\n")) {
    const cells = line.split("|").map((x) => x.trim());
    const names = cells.length > 3 && /已放弃/.test(cells[2]) ? cells[1] : /叫停|撤回/.test(line) && !line.startsWith("|") ? line.split("是")[0] : "";
    for (const name of names.split(/[、,，\s]+/)) if (/^[A-Za-z][A-Za-z0-9]*$/.test(name)) out.add(name);
  }
  return [...out];
}

/** 照抄文件叫 freeze-<帖子编号或短名>[-几].json。短名看哪个帖子的记录标签是“…-短名[几]”结尾；对不上唯一一个就不认。 */
export function freezeOwner(file: string, posts: Record<string, Post>, runs: Record<string, Run[]>): string | undefined {
  const name = file.match(/^freeze-(.+?)(?:-\d+)?\.json$/)?.[1];
  if (!name) return undefined;
  if (posts[name]) return name;
  const tail = new RegExp(`-${name.replace(/[^A-Za-z0-9_]/g, "")}\\d*$`), found = Object.keys(runs).filter((id) => runs[id].some((r) => tail.test(r.tag)));
  return found.length === 1 ? found[0] : undefined;
}

export function loadMother(dir: string): Mother {
  const home = existsSync(join(dir, "posts.json")) ? dir : join(dir, "mother");
  if (!existsSync(join(home, "posts.json"))) throw new Error(`${dir} 里没有 posts.json。还没整理好就先解开打包的那份：tar -xzf mother.tgz -C <空目录>，再 --dir <空目录>/mother`);
  const posts = read<Record<string, Post>>(join(home, "posts.json"), {}), runs = read<Record<string, Run[]>>(join(home, "runs.json"), {});
  // 以后每次跑的存在 runs/ 里，一个文件一条（多 post、version 两个字段），一起算作记录。
  for (const f of files(join(home, "runs")).filter((x) => x.endsWith(".json"))) {
    const run = read<Run | null>(join(home, "runs", f), null);
    if (run?.post && Array.isArray(run.turns)) (runs[run.post] ??= []).push(run);
  }
  for (const list of Object.values(runs)) list.sort((a, b) => a.at.localeCompare(b.at));
  const frozen: Mother["frozen"] = {};
  for (const at of [join(home, "frozen-first-two-steps"), join(home, "frozen")])
    for (const f of files(at)) { const id = freezeOwner(f, posts, runs); if (id) frozen[id] = read(join(at, f), {}); }
  return { posts, runs, frozen, dropped: droppedTags(existsSync(join(home, "tags.md")) ? readFileSync(join(home, "tags.md"), "utf8") : "") };
}

export const STEPS = ["point", "settle", "decide", "do", "tell"] as const;
const LOOKS = /^(?:read_law|state_office|search_web|read_sample_documents|open_page)$/;

/** 以前那次只留了每步的字（没留模型原样答的）：拼一份能照抄的。查答案那步得真叫过一样查法条的，网站代码才认它查过。 */
function fromText(turn: Turn, step: string): Answer[] | undefined {
  const text = turn.steps?.[step];
  if (!text || step === "do" || step === "tell") return undefined;
  if (step !== "settle") return [{ content: text }];
  const look = turn.calls?.find((c) => LOOKS.test(c.name));
  return look ? [{ content: "", tool_calls: [{ name: look.name, arguments: look.arguments ?? {} }] }, { content: text }] : undefined;
}

/**
 * --from 某一步：它前面几步照抄。查关键点、查答案两步先用固定的照抄文件（大家对着同一份比），没有就用最近一次留全了的记录。
 * 凑不齐就返回缺哪几步，这个帖子从头跑。
 */
export function freezeFor(mother: Mother, id: string, from: string): { frozen?: Record<string, Answer[]>; missing?: string[] } {
  const need = STEPS.slice(0, STEPS.indexOf(from as (typeof STEPS)[number]));
  const fixed = mother.frozen[id] ?? {}, past = [...(mother.runs[id] ?? [])].reverse().filter((r) => !mother.dropped.includes(r.tag.split("-")[0])).map((r) => r.turns[0]).filter(Boolean);
  const have = (list: (s: string) => Answer[] | undefined) => (need.every((s) => list(s)?.length) ? Object.fromEntries(need.map((s) => [s, list(s) as Answer[]])) : undefined);
  // 前两步要出自同一处：关键点和它的答案配着才对得上。
  const got = have((s) => fixed[s]) ?? past.map((t) => have((s) => t.raw?.[s] ?? fixed[s] ?? fromText(t, s))).find(Boolean) ?? past.map((t) => have((s) => fixed[s] ?? fromText(t, s))).find(Boolean);
  return got ? { frozen: got } : { missing: need.filter((s) => !fixed[s] && !past.some((t) => t.raw?.[s] || fromText(t, s))) };
}

/** 拿哪一次当左边：最近的一次（放弃掉的改法不算），回合数够的优先。给了 --against 就只在那个开头里挑。 */
export function against(mother: Mother, id: string, turns: number, prefix?: string): Run | undefined {
  const list = [...(mother.runs[id] ?? [])].reverse().filter((r) => (prefix ? r.tag.startsWith(prefix) : !mother.dropped.includes(r.tag.split("-")[0])));
  return list.find((r) => r.turns.length >= turns) ?? list[0];
}

/** 回话里从信头那一行起是信。 */
export function splitLetter(reply: string): [string, string] {
  reply = reply.replace(/\u2063/g, "");
  const at = reply.search(/^(?:Subject|主题|标题|Asunto)\s*[:：]/m);
  return at < 0 ? [reply, ""] : [reply.slice(0, at).trim(), reply.slice(at).trim()];
}

const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function cell(t: Turn | undefined): string {
  if (!t) return "<td>（没有）</td>";
  const [said, letter] = splitLetter(t.reply ?? "");
  const block = (name: string, text: string) => (text ? `<h4>${name}</h4><pre>${esc(text)}</pre>` : "");
  const hands = (t.calls ?? []).map((c) => `<li><details><summary>${esc(c.name)}</summary><pre>${esc(JSON.stringify(c.arguments ?? {}, null, 1))}</pre></details></li>`).join("");
  const steps = Object.entries(t.steps ?? {}).map(([name, text]) => `<h5>${esc(name)}</h5><pre>${esc(String(text))}</pre>`).join("");
  return `<td><p>${t.seconds ?? "?"} 秒</p>${block("出错", (t.errors ?? []).join("\n"))}${block("回话", said)}${block("回话后补的一句", t.more ?? "")}${block("信", letter)}<h4>动了哪些手</h4>${hands ? `<ol>${hands}</ol>` : "<p>没有</p>"}${steps ? `<details><summary>每一步说了什么</summary>${steps}</details>` : ""}</td>`;
}

export function page(title: string, rows: { id: string; before?: Run; now: Run; note?: string }[]): string {
  const posts = rows.map(({ id, before, now, note }) => {
    const turns = Array.from({ length: Math.max(now.turns.length, before?.turns.length ?? 0) }, (_, i) => {
      const said = now.turns[i]?.said ?? before?.turns[i]?.said ?? "", old = before?.turns[i];
      const other = old && now.turns[i] && old.said.trim() !== now.turns[i].said.trim() ? `<p>左边这一回合他说的不一样：</p><pre>${esc(old.said)}</pre>` : "";
      return `<details${i ? "" : " open"}><summary>第 ${i + 1} 回合他说的：${esc(said.slice(0, 80))}</summary><pre>${esc(said)}</pre>${other}</details><table><tr><th>以前：${before ? `${esc(before.tag)}（${esc(before.at)}）` : "没有记录"}</th><th>这次：${esc(now.tag)}（${esc(now.at)}）</th></tr><tr>${cell(old)}${cell(now.turns[i])}</tr></table>`;
    }).join("");
    return `<h2 id="${esc(id)}">${esc(id)}</h2>${note ? `<p>${esc(note)}</p>` : ""}${turns}`;
  }).join("");
  // 只用边框分块：他电脑上是高对比模式，底色看不出来。
  return `<!DOCTYPE html>\n<html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{font-family:sans-serif;margin:16px}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid;vertical-align:top;padding:8px}pre{white-space:pre-wrap;overflow-wrap:anywhere}h2{border-top:3px solid;padding-top:8px}</style></head><body><h1>${esc(title)}</h1><p>${rows.map((r) => `<a href="#${esc(r.id)}">${esc(r.id)}</a>`).join(" · ")}</p>${posts}</body></html>\n`;
}

const pacific = (d: Date) => d.toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" }).slice(0, 16);

/** 一回合：另起一个 run.ts。返回退出码。 */
function turn(args: string[], env: NodeJS.ProcessEnv, log: string): Promise<number> {
  return new Promise((done) => {
    const to = openSync(log, "w");
    // 直接起 node，不经过 shell：帖子的话只在文件里，进不了命令行。
    const child = spawn(process.execPath, ["--import", "tsx", join(__dirname, "run.ts"), ...args], { cwd: resolve(__dirname, "../.."), env, stdio: ["ignore", to, to] });
    const stop = setTimeout(() => child.kill(), TURN_MS);
    child.on("close", (code) => { clearTimeout(stop); closeSync(to); done(code ?? 1); });
  });
}

async function main() {
  const arg = (name: string) => { const at = process.argv.indexOf(`--${name}`); return at >= 0 ? process.argv[at + 1] : undefined; };
  const dir = resolve(arg("dir") ?? DEFAULT_DIR), mother = loadMother(dir), home = existsSync(join(dir, "posts.json")) ? dir : join(dir, "mother");
  if (process.argv.includes("--list")) {
    for (const [id, p] of Object.entries(mother.posts)) console.log(`${id}\t${p.says.length} 回合\t记录 ${mother.runs[id]?.length ?? 0}\t${mother.frozen[id] ? "有照抄文件" : ""}\t${p.says[0].split("\n")[0].slice(0, 60)}`);
    return;
  }
  const wanted = arg("posts"), tag = arg("tag"), from = arg("from"), answer = arg("answer") ?? "mail";
  if (!wanted || !tag) throw new Error("need --posts 编号,编号|all 和 --tag 改了什么（--list 看有哪些帖子）");
  if (/[\\/:*?"<>|]/.test(tag)) throw new Error("--tag 里不要放 \\ / : * ? \" < > |，它要当文件名");
  if (answer !== "mail" && answer !== "cli") throw new Error("--answer 只认 mail 或 cli");
  if (from && !["decide", "do", "tell"].includes(from)) throw new Error("--from 只认 decide、do、tell");
  const ids = wanted === "all" ? Object.keys(mother.posts) : wanted.split(",").map((x) => x.trim()).filter(Boolean);
  const unknown = ids.filter((id) => !mother.posts[id]);
  if (unknown.length) throw new Error(`没有这几个帖子：${unknown.join(", ")}`);
  const atOnce = Math.max(1, Number(arg("at-once") ?? 2) || 2), times = Math.max(1, Number(arg("times") ?? 1) || 1), most = Number(arg("turns") ?? 0) || Infinity;

  const envFile = arg("env"), fromFile = envFile ? parse(readFileSync(envFile)) : {};
  const env: NodeJS.ProcessEnv = { ...process.env, ...fromFile, ...(envFile ? { STAND_IN_ENV_KEYS: Object.keys(fromFile).join(",") } : {}) };
  // 一分网关的钱不花：钥匙不往下带，查法条改按词查。
  delete env.AI_GATEWAY_API_KEY;
  env.STAND_IN_NO_GATEWAY = "1";

  const date = pacific(new Date()).slice(0, 10), saved = join(home, "runs");
  mkdirSync(saved, { recursive: true });
  const stamp = `${date.replaceAll("-", "")}-${pacific(new Date()).slice(11).replace(":", "")}`;
  let name = `${stamp}-${tag}`;
  for (let n = 2; existsSync(join(saved, `${name}.html`)); n++) name = `${stamp}-${tag}-${n}`;
  const work = resolve(arg("work") ?? join(tmpdir(), "stand-in-mother", `${name}-${process.pid}`));
  mkdirSync(work, { recursive: true });
  const code = String(spawnSync("git", ["describe", "--always", "--dirty"], { cwd: __dirname, encoding: "utf8" }).stdout ?? "").trim();
  const made = new Map<Run, string>(), rows: { id: string; before?: Run; now: Run; note?: string }[] = [];
  const save = () => {
    for (const [run, file] of made) writeFileSync(join(saved, file), JSON.stringify(run, null, 1));
    writeFileSync(join(saved, `${name}.html`), page(name, rows));
  };
  console.log(`工作目录 ${work}${answer === "mail" ? `\n有人回答请求：node scripts/stand-in/next.mjs ${work}` : ""}`);

  let stopped = "";
  const queue = ids.flatMap((id) => Array.from({ length: times }, (_, i) => ({ id, i: i + 1 })));
  const one = async ({ id, i }: { id: string; i: number }) => {
    const post = mother.posts[id], says = post.says.slice(0, most);
    const got = from ? freezeFor(mother, id, from) : {};
    const note = got.missing ? `以前的记录里缺 ${got.missing.join("、") || "配得上的"} 这步，这个帖子从头跑。` : got.frozen ? `${from} 前面几步照抄，秒数只算真跑的部分。` : undefined;
    const label = times > 1 ? `${tag}#${i}` : tag;
    const haiku = env.STAND_IN_HAIKU === "1";
    const version = `${tag}；${got.frozen ? `${from} 前面照抄` : "从头跑"}；代码 ${code}；${answer}${haiku ? "，全用 Haiku" : ""}`;
    const now: Run = { post: id, version, tag: label, at: `${pacific(new Date())} PT`, turns: [], code, answer, ...(got.frozen ? { from } : {}), ...(haiku ? { haiku } : {}) };
    made.set(now, `${name.replace(stamp, `${stamp}-${id}`)}${times > 1 ? `-${i}` : ""}.json`);
    rows.push({ id: times > 1 ? `${id}#${i}` : id, before: against(mother, id, says.length, arg("against")), now, note });
    if (note) console.log(`${id}: ${note}`);
    let state = "";
    for (const [n, said] of says.entries()) {
      if (stopped) break;
      const at = join(work, `${id}-${i}-t${n + 1}`);
      mkdirSync(at, { recursive: true });
      writeFileSync(join(at, "said.txt"), said);
      const freeze = n === 0 && got.frozen ? join(at, "freeze.json") : "";
      if (freeze) writeFileSync(freeze, JSON.stringify(got.frozen));
      const exit = await turn(["--text-file", join(at, "said.txt"), "--out", at, "--answer", answer, ...(state ? ["--state", state] : []), ...(post.region ? ["--region", post.region] : []), ...(freeze ? ["--freeze", freeze] : [])], env, join(at, "run.log"));
      const result = read<{ seconds?: number; errors?: string[]; calls?: Call[] }>(join(at, "result.json"), {});
      const raw = read<Record<string, Answer[]>>(join(at, "steps.json"), {});
      const text = (file: string) => (existsSync(join(at, file)) ? readFileSync(join(at, file), "utf8") : "");
      const errors = [...(result.errors ?? []), ...(exit && !result.errors?.length ? [`没跑成（退出码 ${exit}），看 ${join(at, "run.log")}`] : [])];
      now.turns.push({ said, reply: text("reply.txt"), more: text("more.txt"), steps: Object.fromEntries(Object.entries(raw).map(([s, list]) => [s, String(list.at(-1)?.content ?? "")])), raw, errors, calls: result.calls ?? [], seconds: result.seconds });
      save();
      console.log(`${id}${times > 1 ? `#${i}` : ""} 第 ${n + 1}/${says.length} 回合 ${exit ? "失败" : "好了"}${result.seconds === undefined ? "" : `，${result.seconds} 秒`}`);
      if (exit === 3) stopped = "登录失效、用量到顶或余额不够";
      state = join(at, "state.json");
      if (exit || !existsSync(state)) break;
    }
  };
  await Promise.all(Array.from({ length: Math.min(atOnce, queue.length) }, async () => { while (queue.length && !stopped) await one(queue.shift() as { id: string; i: number }); }));
  save();
  writeFileSync(join(work, "finished"), stopped ? `stopped: ${stopped}` : "ok");
  if (stopped) console.log(`停了：${stopped}`);
  console.log(`记录 ${[...made.values()].map((f) => join(saved, f)).join("\n     ")}\n并排 ${join(saved, `${name}.html`)}`);
  if (stopped || [...made.keys()].some((r) => r.turns.some((t) => t.errors?.length))) process.exitCode = 1;
}
if (process.argv[1]?.endsWith("mother.ts")) void main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
