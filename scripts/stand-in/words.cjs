// 没有网关钥匙时的向量：按词面。分数只保证排序有用，和线上的语义分数不是一回事。
const DIM = 512, BASE = 0.4;
const COMMON = new Set("the a an and or of to for in on at by with from your you their they it is are be not no who what when how that this its as if into out one any all has have can may will would should must does do".split(" "));
const of = (s) => (String(s).toLowerCase().match(/[a-z]{3,}|[\u4e00-\u9fff]/g) ?? []).filter((w) => !COMMON.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, ""));
const slot = (w) => { let h = 0; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1 + (h % (DIM - 1)); };
const seen = new Map();
/** 第一维是固定底分，其余是词袋：两段话的点积 = BASE + (1-BASE)×词面余弦。 */
function vector(text) {
  const v = new Array(DIM).fill(0);
  for (const w of of(text)) v[slot(w)] += 1;
  const n = Math.hypot(...v) || 1, out = v.map((x) => (x / n) * Math.sqrt(1 - BASE));
  out[0] = Math.sqrt(BASE);
  seen.set(out.slice(0, 8).map((x) => x.toFixed(4)).join(",") + "|" + out.reduce((a, x, i) => a + x * i, 0).toFixed(1), text);
  return out;
}
/** SQL 里那串向量是哪段话算出来的。 */
function behind(literal) {
  const v = JSON.parse(literal), n = Math.hypot(...v) || 1, u = v.map((x) => x / n);
  return seen.get(u.slice(0, 8).map((x) => x.toFixed(4)).join(",") + "|" + u.reduce((a, x, i) => a + x * i, 0).toFixed(1)) ?? "";
}
module.exports = { of, vector, behind };
