// 库的替身。有 POSTGRES_URL（jimmy 的电脑）：读照常，任何写语句当场吞掉。
// 没有（云端）：法条和章程样本从 --law 给的本地 JSON 里按词面挑，其余一律空。
const fs = require("node:fs");
const WRITES = /\b(insert|update|delete|alter|create|drop|truncate|grant)\b/i;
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
module.exports = function standInPostgres(url, options) {
  const real = url && !url.startsWith("stand-in:") ? require("postgres")(url, options) : undefined;
  const sql = (strings, ...values) => {
    if (!Array.isArray(strings) || !strings.raw) return real ? real(strings, ...values) : strings;
    const text = strings.join("?");
    if (WRITES.test(text)) return Promise.resolve([]);
    return real ? real(strings, ...values) : Promise.resolve(pick(text, values));
  };
  sql.end = async () => real?.end();
  sql.json = (x) => (real ? real.json(x) : x);
  sql.begin = async () => [];
  sql.unsafe = async () => [];
  sql.array = (x) => (real ? real.array(x) : x);
  return sql;
};
