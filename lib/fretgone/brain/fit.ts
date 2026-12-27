// 查到的东西交给模型前收进长度上限。原来在 JSON 字串上硬切（2026-12-27：章程样本 1.6–1.8 万字，每次丢掉排在后面的外州几段，JSON 断在半截）。
// 现在整段整段地放，放不下的整段不要，写明丢了几段；单单一段就超长的，才在句子或行末切开。
export const MOST = 12_000;
const LISTS = ["passages", "moves", "notes", "hits"];
const size = (x: unknown) => (JSON.stringify(x) ?? "").length;

/** 切在最后一个句末或行末，后面写明少了多少。 */
export function cutText(text: string, keep: number): string {
  if (text.length <= keep) return text;
  const head = text.slice(0, Math.max(0, keep - 40));
  const end = [...head.matchAll(/\n|[.!?](?=\s)|[。！？]/g)].at(-1);
  // 没有句末、或最后一个句末太靠前（扫描件常这样），就切在字上，不把大半段都丢掉。
  const at = end ? end.index + end[0].length : 0;
  const kept = head.slice(0, at * 4 > head.length ? at : head.length).trimEnd();
  return `${kept}\n[${text.length - kept.length} characters left out]`;
}

/** 最长的那个字串在哪。 */
function longest(x: unknown, set: (v: string) => void = () => {}): { text: string; set: (v: string) => void } {
  if (typeof x === "string") return { text: x, set };
  let best = { text: "", set };
  if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) {
    const got = longest(v, (s) => { (x as Record<string, unknown>)[k] = s; });
    if (got.text.length > best.text.length) best = got;
  }
  return best;
}

/** 整段取舍。两组轮着放（样本：本州、外州；招数：招、提醒），每组排在前面的最近。 */
function whole(out: object, state: string): unknown {
  const top = Array.isArray(out);
  const lists: [string, unknown[]][] = top ? [["", out as unknown[]]] : Object.entries(out).filter((e): e is [string, unknown[]] => LISTS.includes(e[0]) && Array.isArray(e[1]));
  const queues = lists.flatMap(([key, list]) => {
    const all = list.map((item, at) => ({ key, item, at }));
    const home = all.filter((x) => (x.item as { state?: unknown } | null)?.state === state);
    return [home, all.filter((x) => !home.includes(x))];
  }).filter((q) => q.length);
  const total = lists.reduce((n, [, l]) => n + l.length, 0);
  const kept = new Set<unknown>();
  const build = () => {
    const pick = (key: string) => queues.flat().filter((x) => x.key === key && kept.has(x)).sort((a, b) => a.at - b.at).map((x) => x.item);
    const left = total - kept.size;
    if (top) return left ? [...pick(""), { left_out: left }] : pick("");
    return { ...out, ...Object.fromEntries(lists.map(([key]) => [key, pick(key)])), ...(left ? { left_out: left } : {}) };
  };
  // 读功能：他要的第一个一定给，装不下就切里面的长字串。
  if (top && total) kept.add(queues[0][0]);
  for (let i = 0; i < Math.max(0, ...queues.map((q) => q.length)); i++) for (const q of queues) {
    if (!q[i] || kept.has(q[i])) continue;
    kept.add(q[i]);
    if (size(build()) > MOST) kept.delete(q[i]);
  }
  return build();
}

/** state：他的州代号，样本分组用。 */
export function fit(out: unknown, state = ""): string {
  if (typeof out === "string") return cutText(out, MOST);
  const json = JSON.stringify(out) ?? "";
  if (json.length <= MOST) return json;
  const got = structuredClone(whole(out as object, state)) as Record<string, unknown>;
  for (let i = 0; i < 20 && size(got) > MOST; i++) {
    const s = longest(got);
    s.set(cutText(s.text, Math.max(0, s.text.length - (size(got) - MOST) - 20)));
    // 打开文件：读到第几行跟着改，好接着读。
    if (typeof got.from === "number" && typeof got.to === "number" && typeof got.text === "string") got.to = got.from + got.text.split("\n").length - 2;
  }
  return JSON.stringify(got).slice(0, MOST);
}
