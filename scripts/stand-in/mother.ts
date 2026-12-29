// 母体：攒下来的一批帖子和以前跑过的记录，改了提示词以后挑几个重跑，跟以前那次并排看。不打分、不设过关线、不拦任何东西。
//   npx tsx scripts/stand-in/mother.ts --posts <编号,编号|all> --tag 改了什么 [--from decide] [--answer mail|cli] [--at-once 2] [--times 1]
//     [--turns N] [--dir 材料文件夹] [--env .env.local] [--against 以前的标签开头] [--work 目录]
//     [--about 用途,用途（材料里的 groups.json）] [--part 2/7]；--list 只列帖子和用途；--page 标签：不跑，把记录并成一页。
// 材料（帖子、记录）放在仓库外面的文件夹里（--dir），仓库是公开的，里面的字一个都不许提交。用法见 README.md。
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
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
/** 一个用途：use 是用得着它的帖子，not 是用不着它的（看有没有带坏别的）。 */
export type Group = { use?: string[]; not?: string[] };
export type Mother = { posts: Record<string, Post>; runs: Record<string, Run[]>; frozen: Record<string, Record<string, Answer[]>>; dropped: string[]; groups: Record<string, Group> };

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
    let run: Run | null = null;
    // 好几处同时在写：读到半截的、写坏的跳过，不让整页出不来。
    try { run = read<Run | null>(join(home, "runs", f), null); } catch { console.warn(`读不了，跳过：runs/${f}`); }
    if (run?.post && typeof run.tag === "string" && typeof run.at === "string" && Array.isArray(run.turns)) (runs[run.post] ??= []).push(run);
  }
  for (const list of Object.values(runs)) list.sort((a, b) => a.at.localeCompare(b.at));
  const frozen: Mother["frozen"] = {};
  for (const at of [join(home, "frozen-first-two-steps"), join(home, "frozen")])
    for (const f of files(at)) { const id = freezeOwner(f, posts, runs); if (id) frozen[id] = read(join(at, f), {}); }
  return { posts, runs, frozen, groups: read(join(home, "groups.json"), {}), dropped: droppedTags(existsSync(join(home, "tags.md")) ? readFileSync(join(home, "tags.md"), "utf8") : "") };
}

/** --posts 和 --about 挑出来的帖子，两样合起来；unused 是只因为“用不着它”才进来的。 */
export function choose(mother: Mother, posts?: string, about?: string): { ids: string[]; unused: Set<string> } {
  const list = (x?: string) => (x ?? "").split(/[,，]/).map((v) => v.trim()).filter(Boolean);
  const used = new Set(posts === "all" ? Object.keys(mother.posts) : list(posts)), other = new Set<string>();
  for (const name of list(about)) {
    const group = mother.groups[name];
    if (!group) throw new Error(`groups.json 里没有“${name}”。有的是：${Object.keys(mother.groups).join("、") || "（还没有这个文件）"}`);
    for (const id of group.use ?? []) used.add(id);
    for (const id of group.not ?? []) other.add(id);
  }
  const unused = new Set([...other].filter((id) => !used.has(id))), ids = [...used, ...unused], unknown = ids.filter((id) => !mother.posts[id]);
  if (unknown.length) throw new Error(`没有这几个帖子：${unknown.join(", ")}`);
  return { ids, unused };
}

/** 这帖跑一遍大约几秒：最近一次记录的实际秒数（同样从哪步起的优先），按回合折算。这次标签自己的记录不算。没记录返回 undefined。 */
function secondsOf(mother: Mother, id: string, turns: number, tag?: string, from?: string): number | undefined {
  const past = (mother.runs[id] ?? []).flatMap((r) => {
    if (tag !== undefined && r.tag.replace(/#\d+$/, "") === tag) return [];
    const timed = r.turns.slice(0, turns).filter((t) => t.seconds !== undefined && !t.errors?.length);
    return timed.length ? [{ from: r.from, each: timed.reduce((n, t) => n + (t.seconds ?? 0), 0) / timed.length }] : [];
  });
  const last = past.filter((r) => r.from === from).at(-1) ?? past.at(-1);
  return last && last.each * turns;
}

/**
 * 分成 n 份取第 k 份：按最近一次的实际秒数摊匀（长的先分，给当时最轻的那份），没记录的按回合数照平均秒数估。
 * 这次标签自己的记录不看：先跑完的几份往 runs/ 写了东西，晚开跑的分出来还一样。
 */
export function split(mother: Mother, ids: string[], n: number, most = Infinity, tag?: string, from?: string): string[][] {
  const turns = (id: string) => Math.min(mother.posts[id].says.length, most);
  const known = new Map(ids.map((id) => [id, secondsOf(mother, id, turns(id), tag, from)]));
  const timed = ids.filter((id) => known.get(id) !== undefined);
  const perTurn = timed.length ? timed.reduce((sum, id) => sum + (known.get(id) ?? 0), 0) / timed.reduce((sum, id) => sum + turns(id), 0) : 1;
  const weight = (id: string) => known.get(id) ?? turns(id) * perTurn;
  const bins = Array.from({ length: n }, () => ({ load: 0, ids: [] as string[] }));
  for (const id of [...ids].sort((a, b) => weight(b) - weight(a) || a.localeCompare(b))) {
    const bin = bins.reduce((x, y) => (y.load < x.load || (y.load === x.load && y.ids.length < x.ids.length) ? y : x));
    bin.load += weight(id);
    bin.ids.push(id);
  }
  return bins.map((b) => b.ids);
}

/** 只在还没有这个文件时写（几处抢同一个名字，只有一处成）。 */
function claim(file: string, data: string): boolean {
  try { writeFileSync(file, data, { flag: "wx" }); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === "EEXIST") return false; throw e; }
}

/** 在 dir 里占一个没人用的 <base>.html，撞名就加编号。返回占到的名字（不带后缀）。 */
export function freeName(dir: string, base: string): string {
  let name = base;
  for (let n = 2; !claim(join(dir, `${name}.html`), ""); n++) name = `${base}-${n}`;
  return name;
}

/**
 * --part 2/7。同一标签、同样几帖的分法，第一处算出来就存在 parts/ 里，后开跑的照用，
 * 这样中间别的标签往 runs/ 写了新记录，也不重不漏。
 */
export function part(mother: Mother, ids: string[], spec: string, most = Infinity, tag?: string, from?: string, home?: string): string[] {
  const [, k, n] = spec.match(/^(\d+)\/(\d+)$/)?.map(Number) ?? [];
  if (!n || k < 1 || k > n) throw new Error("--part 写成 2/7 这样：分几份、要第几份");
  const work = () => split(mother, ids, n, most, tag, from);
  if (!home || tag === undefined) return work()[k - 1];
  const key = createHash("sha1").update(JSON.stringify([tag, n, String(most), [...ids].sort()])).digest("hex").slice(0, 12);
  const dir = join(home, "parts"), file = join(dir, `${key}.json`);
  mkdirSync(dir, { recursive: true });
  if (!existsSync(file)) claim(file, JSON.stringify(work()));
  // 别处刚占到名字、还没写完：等一下再读。
  for (let tries = 0; ; tries++) {
    try { return (JSON.parse(readFileSync(file, "utf8")) as string[][])[k - 1]; }
    catch (e) { if (tries >= 50) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
  }
}

/** --page：同一个标签的各份记录，每份配它的“上一次”（同一帖里比它早、不是这个标签、没放弃的最近一次；--against 可指定）。 */
export function gather(mother: Mother, tag: string, ids: string[], prefix?: string): { id: string; before?: Run; now: Run; note?: string }[] {
  const same = (r: Run) => r.tag.replace(/#\d+$/, "") === tag;
  return ids.flatMap((id) => {
    const list = mother.runs[id] ?? [], mine = list.filter(same);
    return mine.map((now, i) => {
      const earlier = list.filter((r) => !same(r) && (prefix ? r.tag.startsWith(prefix) : r.at <= now.at && !mother.dropped.includes(r.tag.split("-")[0])));
      return { id: mine.length > 1 ? `${id}#${i + 1}` : id, before: earlier.at(-1), now, note: now.version };
    });
  });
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
  const hands = (t.calls ?? []).map((c: Call | string) => (typeof c === "string" ? { name: c } : c)).map((c) => `<li><details><summary>${esc(c.name)}</summary><pre>${esc(JSON.stringify(c.arguments ?? {}, null, 1))}</pre></details></li>`).join("");
  const steps = Object.entries(t.steps ?? {}).map(([name, text]) => `<h5>${esc(name)}</h5><pre>${esc(String(text))}</pre>`).join("");
  return `<td><p>${t.seconds ?? "?"} 秒</p>${block("出错", (t.errors ?? []).join("\n"))}${block("回话", said)}${block("回话后补的一句", t.more ?? "")}${block("信", letter)}<h4>动了哪些手</h4>${hands ? `<ol>${hands}</ol>` : "<p>没有</p>"}${steps ? `<details><summary>每一步说了什么</summary>${steps}</details>` : ""}</td>`;
}

export function page(title: string, rows: { id: string; before?: Run; now: Run; note?: string }[]): string {
  const posts = rows.map(({ id, before, now, note }) => {
    const turns = Array.from({ length: Math.max(now.turns.length, before?.turns.length ?? 0) }, (_, i) => {
      const said = String(now.turns[i]?.said ?? before?.turns[i]?.said ?? ""), old = before?.turns[i];
      const other = old && now.turns[i] && String(old.said).trim() !== String(now.turns[i].said).trim() ? `<p>左边这一回合他说的不一样：</p><pre>${esc(old.said)}</pre>` : "";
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
    for (const [name, g] of Object.entries(mother.groups)) console.log(`--about ${name}\t用得着：${(g.use ?? []).join(",")}\t用不着：${(g.not ?? []).join(",")}`);
    return;
  }
  const wanted = arg("posts"), about = arg("about"), share = arg("part"), pageTag = arg("page"), tag = arg("tag"), from = arg("from"), answer = arg("answer") ?? "mail";
  const most = Number(arg("turns") ?? 0) || Infinity;
  const picked = choose(mother, wanted ?? (pageTag && !about ? "all" : undefined), about);
  const ids = share ? part(mother, picked.ids, share, most, pageTag ?? tag, from, home) : picked.ids;
  const suffix = share ? `-p${share.replace("/", "of")}` : "";
  const stampNow = () => pacific(new Date()).replace(/[-:]/g, "").replace(" ", "-");
  if (pageTag !== undefined) {
    const rows = gather(mother, pageTag, ids, arg("against"));
    if (!rows.length) throw new Error(`runs/ 里没有标签是“${pageTag}”的记录`);
    mkdirSync(join(home, "runs"), { recursive: true });
    const posted = new Set(rows.map((r) => r.id.split("#")[0])).size;
    const file = join(home, "runs", `${freeName(join(home, "runs"), `${stampNow()}-${pageTag}${suffix}-${posted}posts-page`)}.html`);
    writeFileSync(file, page(pageTag, rows));
    console.log(`${rows.length} 份记录，并排 ${file}`);
    return;
  }
  if (!(wanted || about) || !tag) throw new Error("need --posts 编号,编号|all 或 --about 用途，和 --tag 改了什么（--list 看有哪些）");
  if (/[\\/:*?"<>|]/.test(tag)) throw new Error("--tag 里不要放 \\ / : * ? \" < > |，它要当文件名");
  if (answer !== "mail" && answer !== "cli") throw new Error("--answer 只认 mail 或 cli");
  if (from && !(STEPS as readonly string[]).includes(from)) throw new Error(`--from 只认 ${STEPS.join("、")}`);
  const atOnce = Math.max(1, Number(arg("at-once") ?? 2) || 2), times = Math.max(1, Number(arg("times") ?? 1) || 1);

  const envFile = arg("env"), fromFile = envFile ? parse(readFileSync(envFile)) : {};
  const env: NodeJS.ProcessEnv = { ...process.env, ...fromFile, ...(envFile ? { STAND_IN_ENV_KEYS: Object.keys(fromFile).join(",") } : {}) };
  // 一分网关的钱不花：钥匙不往下带，查法条改按词查。
  delete env.AI_GATEWAY_API_KEY;
  env.STAND_IN_NO_GATEWAY = "1";

  const saved = join(home, "runs");
  mkdirSync(saved, { recursive: true });
  const stamp = stampNow();
  const name = freeName(saved, `${stamp}-${tag}${suffix}-${ids.length}posts`);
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
    // 从第一步起就是从头跑，没有要照抄的。
    const got = from && from !== "point" ? freezeFor(mother, id, from) : {};
    const beside = picked.unused.has(id) ? "这个帖子用不着这次挑的用途，看有没有被带坏。" : "";
    const how = got.missing ? `以前的记录里缺 ${got.missing.join("、") || "配得上的"} 这步，这个帖子从头跑。` : got.frozen ? `${from} 前面几步照抄，秒数只算真跑的部分。` : undefined;
    const note = [beside, how].filter(Boolean).join(" ") || undefined;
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
