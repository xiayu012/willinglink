// 库的替身：每条语句都过 gate.cjs 那道闸，只有查法条、章程样本的放行，别的一律不出这台电脑。
// 放行的去哪儿查：--law 给的本地 JSON（按词面挑）；没给就是真库或本机装好的库（run.ts 交给闸的那个连接，只读事务）。
const fs = require("node:fs");
const gate = require("./gate.cjs");
const words = require("./words.cjs");
const local = () => {
  const file = process.env.STAND_IN_LAW;
  return file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
};
function pick(sql, values) {
  const table = sql.match(/fretgone\.(law_passage|sample_passage)/)?.[1];
  if (!table) return [];
  const rows = local()[table] ?? [];
  const state = values.find((v) => typeof v === "string" && /^[A-Z]{2}$/.test(v)) ?? (/state = 'US'/.test(sql) ? "US" : "");
  const asked = values.map((v) => (typeof v === "string" && v.startsWith("[") ? words.behind(v) : typeof v === "string" && v.includes(" | ") ? v : "")).join(" ");
  const want = new Set(words.of(asked));
  return rows
    .filter((r) => (table === "sample_passage" && /state <> /.test(sql) ? true : !state || r.state === state))
    .map((r) => { const hit = words.of(r.body).filter((w) => want.has(w)); const n = new Set(hit).size; return { ...r, n, dist: 1 - n / (want.size || 1), d: 1 - n / (want.size || 1) }; })
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n || a.body.length - b.body.length)
    .slice(0, 20);
}
let library;
/** run.ts 把连接串交到这里，环境里就不留了。 */
exports = module.exports = () => gate.gatedSql((strings, values, text) => (library && !process.env.STAND_IN_LAW ? library(strings, values) : pick(text, values)));
exports.connect = (url) => { library = gate.readOnlyLibrary(url); };
