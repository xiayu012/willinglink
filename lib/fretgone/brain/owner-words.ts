// jimmy 的原话（2026-12-19：“我和你之间的聊天记录……打开这个接口给它接进去”）。
// 档案本来就在云端：仓库 xiayu012/xia-mind 的 core.md，每天自动归档；jimmy 同日把它改成了公开，所以直接读，不用钥匙，不另存一份。
// 读不到时当作没有这份资料，AI 照常用项目文件。
const URL_CORE = "https://raw.githubusercontent.com/xiayu012/xia-mind/main/core.md";
const FRESH = 10 * 60_000;

/** 内容不筛（2026-12-19 jimmy：“其实我是愿意我的所有的话都能够被看到”，什么时候该翻、什么话不对劲由 AI 自己判断，不写死规则）。
 *  只遮真能被拿去用的东西：密钥、电话、邮箱，其中有别人的。 */
export const maskContacts = (s: string) =>
  s
    .replace(/\b(AIza[\w-]{20,}|sk-[\w-]{20,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|vck_\w{20,})/g, "[hidden]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z]{2,})+/g, "[email hidden]")
    .replace(/(?<![\w-])(\+?1[ .-]?)?\(?[2-9]\d{2}\)?[ .-]?\d{3}[ .-]?\d{4}(?![\w-])/g, "[phone hidden]");

let kept: { at: number; lines: string[] } | undefined;

/** 最近一次读档案没读到，手上也没有旧的。 */
export const ownerWordsLost = () => lost;
let lost = false;

export async function ownerWords(request: typeof fetch = fetch): Promise<string[]> {
  if (kept && Date.now() - kept.at < FRESH) return kept.lines;
  try {
    const res = await request(URL_CORE, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`archive ${res.status}`);
    const text = await res.text();
    if (!text.startsWith("# jimmy")) throw new Error("archive looks wrong");
    kept = { at: Date.now(), lines: maskContacts(text).split(/\r?\n/) };
    lost = false;
  } catch (error) {
    console.warn("Owner words failed", error instanceof Error ? error.message.slice(0, 80) : "unknown");
    // 读不到就用上一份；十分钟内不再反复去敲。
    kept = { at: Date.now(), lines: kept?.lines ?? [] };
    lost = !kept.lines.length;
  }
  return kept.lines;
}
