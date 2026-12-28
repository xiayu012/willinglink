// 替身的闸：带访客号跑真网站代码时，生产库一个字不写，一封信不寄。默认全拒，只放行认得的几样：
//   库：只有法条和章程样本两张表的纯查询，而且在服务器自己的只读事务里跑。别的读当作空表，写给一个“办成了”的假回执。
//   网：只连库、网关，和网站 AI 打开网页时那一个网址；别的主机连套接字都建不起来。
// 每拒一次记一笔，只记哪张表、哪个主机，不记内容。
const net = require("node:net");
const { AsyncLocalStorage } = require("node:async_hooks");

const TABLES = new Set(["fretgone.law_passage", "fretgone.sample_passage"]);
/** 出现哪一个都不放行（引号里的字先去掉再看）。 */
const NEVER = /\b(insert|update|delete|merge|alter|create|drop|truncate|grant|revoke|copy|call|do|set|reset|lock|into|execute|prepare|listen|notify|vacuum|analyze|refresh|reindex|cluster|comment|begin|commit|rollback|share|nextval|setval|set_config|current_setting|dblink\w*|lo_\w+|pg_\w+)\b|;|--|\/\*|\$\$|\$[a-z_]+\$|"/i;

const refused = [];
let tell = () => {};
const refuse = (what) => { refused.push(what); tell(`refused ${what}`); };

/** 去掉引号里的字，剩下的才是语句本身。 */
const bare = (text) => text.replace(/'(?:[^']|'')*'/g, "''");
/** 只有纯查法条、章程样本的才算。认不准的一律不算。 */
function readsLibrary(text) {
  const t = bare(text).trim();
  if (!/^\(*\s*select\b/i.test(t) || NEVER.test(t)) return false;
  const from = [...t.matchAll(/\b(?:from|join)\s+(\(*)\s*([\w.]+)/gi)].map((m) => m[2].toLowerCase());
  // 逗号连表认不全：表名后面跟逗号的不放行。
  if (/\bfrom\s+[\w.]+(?:\s+(?:as\s+)?\w+)?\s*,/i.test(t)) return false;
  const named = [...t.matchAll(/\bfretgone\.\w+/gi)].map((m) => m[0].toLowerCase());
  return named.length > 0 && named.every((x) => TABLES.has(x)) && from.every((x) => TABLES.has(x) || x === "select");
}

const verbOf = (t) => /\b(insert|update|delete|merge|alter|create|drop|truncate|grant|copy|call)\b/i.exec(bare(t))?.[1].toLowerCase();
const tableOf = (t) => (/\b(?:into|update|from|table|join)\s+(?:only\s+)?([\w]+\.[\w]+)/i.exec(bare(t))?.[1] ?? "unknown table").toLowerCase();

let serial = 900_000_000;
const rows = (list, count = list.length) => Object.assign(list, { count, command: "" });
/** 写的回执：库里原来什么都没有的样子。插入算成了一行，returning 要什么给什么；改和删都碰不到行。 */
function receipt(text, values) {
  const t = bare(text), main = verbOf(t);
  if (main !== "insert") return rows([]);
  const want = /\breturning\s+([^)]*)$/i.exec(t)?.[1];
  const head = /insert\s+into\s+[\w.]+\s*\(([^)]*)\)/i.exec(t), cols = head ? head[1].split(",").map((c) => c.trim()) : [];
  const given = head ? /^\s*values\s*\(([\s\S]*)/i.exec(t.slice(head.index + head[0].length))?.[1].split(",").map((x) => x.trim().replace(/\).*$/s, "")) ?? [] : [];
  // 第几个问号就是第几个值。
  const before = head ? (t.slice(0, head.index + head[0].length).match(/\?/g) ?? []).length : 0;
  let nth = before;
  const known = Object.fromEntries(cols.map((c, i) => { const n = given[i]?.startsWith("?") ? values[nth++] : undefined; return [c, n]; }));
  if (!want) return rows([], 1);
  const row = {};
  for (const part of want.split(",").map((x) => x.trim())) {
    if (part === "*") { Object.assign(row, known, { id: known.id ?? ++serial }); continue; }
    const name = (/\bas\s+(\w+)$/i.exec(part)?.[1] ?? /(\w+)(?:::\w+)?$/.exec(part)?.[1] ?? part).toLowerCase();
    row[name] = name === "count" || /^\d+$/.test(name) ? 1 : known[name] ?? (/_at$/.test(name) ? new Date() : ++serial);
  }
  return rows([row]);
}

/** 一条语句：嵌在别的语句里就并进去，等它的时候才跑（跟 postgres 那个包一样）。 */
class Statement {
  constructor(strings, values, run) { Object.assign(this, { strings, values, run }); }
  flat() {
    let text = this.strings[0];
    const values = [];
    this.values.forEach((v, i) => {
      if (v instanceof Statement) { const f = v.flat(); text += f.text; values.push(...f.values); }
      else { text += "?"; values.push(v); }
      text += this.strings[i + 1];
    });
    return { text, values };
  }
  go() { return (this.going ??= Promise.resolve().then(() => this.run(this))); }
  then(a, b) { return this.go().then(a, b); }
  catch(b) { return this.go().catch(b); }
  finally(f) { return this.go().finally(f); }
  execute() { this.go().catch(() => {}); return this; }
  simple() { return this; }
}

/** library(strings, values)：真去查法条的那一下；没有连接时由 db.cjs 给别的办法。 */
function gatedSql(library) {
  const answer = async (statement) => {
    const { text, values } = statement.flat();
    if (readsLibrary(text) && statement.values.every((v) => !(v instanceof Statement) && !(v && v.helper))) return library(statement.strings, statement.values, text);
    if (verbOf(text)) { refuse(`write ${verbOf(text)} ${tableOf(text)}`); return receipt(text, values); }
    refuse(`read ${tableOf(text)} (answered as empty)`);
    // 空表数出来也是一行。
    return /^\s*select\s+count\(\*\)(?:::\w+)?\s+as\s+(\w+)/i.test(text) ? rows([{ [/\bas\s+(\w+)/i.exec(text)[1]]: 0 }]) : rows([]);
  };
  const sql = (strings, ...values) => (Array.isArray(strings) && strings.raw ? new Statement(strings, values, answer) : { helper: true, given: strings });
  sql.unsafe = (text, values = []) => new Statement([String(text).replace(/\$\d+/g, "?")], [], async () => {
    // 拼好的字串一律不碰真库。
    const t = String(text).replace(/\$\d+/g, "?");
    if (verbOf(t)) { refuse(`write ${verbOf(t)} ${tableOf(t)}`); return receipt(t, values); }
    refuse(`read ${tableOf(t)} (answered as empty)`);
    return rows([]);
  });
  sql.json = (x) => x;
  sql.array = (x) => x;
  sql.begin = async (a, b) => (b ?? a)(sql);
  sql.savepoint = sql.begin;
  sql.end = async () => {};
  return sql;
}

/** 真连接：只读事务，先问服务器“是不是只读”，不是就不查。连接串交进来以后环境里就不留了。 */
function readOnlyLibrary(url) {
  const { hostname } = new URL(url);
  allow(hostname);
  let real;
  return (strings, values) => {
    real ??= require("postgres")(url, { max: 3, idle_timeout: 5, prepare: false });
    return real.begin("read only", async (tx) => {
      const [on] = await tx`select current_setting('transaction_read_only') as ro`;
      if (on?.ro !== "on") throw new Error("the stand-in could not get a read-only transaction");
      return tx(strings, ...values);
    });
  };
}

const hosts = new Set();
const allow = (host) => hosts.add(String(host).toLowerCase());
const pages = new AsyncLocalStorage();
/** 装在最底下：不管哪个包、哪种写法，往外连都要过这里。 */
function gateSockets() {
  if (net.Socket.prototype.connect.gated) return;
  const connect = net.Socket.prototype.connect;
  const gated = function (...args) {
    const first = Array.isArray(args[0]) ? args[0][0] : args[0];
    const o = first && typeof first === "object" ? first : typeof first === "number" || /^\d+$/.test(String(first)) ? { host: Array.isArray(args[0]) ? args[0][1] : args[1] } : { path: first };
    const host = String((typeof o.host === "string" && o.host) || o.hostname || o.servername || "localhost").toLowerCase();
    if (o.path || !hosts.has(host)) {
      refuse(`connection ${o.path ? "local pipe" : host}`);
      process.nextTick(() => this.destroy(new Error("refused by the stand-in")));
      return this;
    }
    return connect.apply(this, args);
  };
  gated.gated = true;
  net.Socket.prototype.connect = gated;
}

/** 这些主机连读都不许：自己的网站（一打开就记访客）、发信、短信、部署、内网。 */
const PRIVATE = /(?:^|\.)(?:fretgone\.com|vercel\.app|vercel\.com|vercel\.sh|googleapis\.com|accounts\.google\.com|twilio\.com|telnyx\.com|agentmail\.to|resend\.com|lob\.com|stripe\.com|api\.github\.com|neon\.tech|telegram\.org|localhost|local|internal)$|^(?:\d+\.){3}\d+$|^\[|^[^.]+$/i;
const pageUrl = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username && !PRIVATE.test(u.hostname) ? u : undefined; } catch { return undefined; } };
/** 带着钥匙的请求不是读网页。 */
const carriesKey = (headers) => { let bad = false; new Headers(headers ?? {}).forEach((_, k) => { if (/auth|cookie|key|token|secret/i.test(k)) bad = true; }); return bad; };

module.exports = { readsLibrary, gatedSql, readOnlyLibrary, gateSockets, allow, pageUrl, carriesKey, refuse, refused, receipt, pages, onRefuse: (f) => { tell = f; } };
