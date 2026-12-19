// jimmy 的原话（2026-12-19：“我和你之间的聊天记录……打开这个接口给它接进去”）。
// 档案本来就在云端：私有仓库 xiayu012/xia-mind 的 core.md，每天自动归档。这里只是用只读钥匙去读，不另存一份。
// 没配 XIA_MIND_TOKEN 时当作没有这份资料，AI 照常用项目文件。
const URL_CORE = "https://api.github.com/repos/xiayu012/xia-mind/contents/core.md";
const FRESH = 10 * 60_000;

/** 任何访客都能跟 AI 说话，所以电话、邮箱、密钥在进来时就遮掉。 */
export const maskContacts = (s: string) =>
  s
    .replace(/\b(AIza[\w-]{20,}|sk-[\w-]{20,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|vck_\w{20,})/g, "[hidden]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z]{2,})+/g, "[email hidden]")
    .replace(/(?<![\w-])(\+?1[ .-]?)?\(?[2-9]\d{2}\)?[ .-]?\d{3}[ .-]?\d{4}(?![\w-])/g, "[phone hidden]");

// 整条不给的：环境操作（账号、登录、电脑），提到密钥、账号、余额、充值的，以及另一个项目（信息流、出图）的话。
const OFF_TOPIC = /领域:环境操作/;
const PRIVATE = /密钥|钥匙|密码|账号|账户|登录|余额|充值|信用卡|用量|额度|token|secret|password|api ?key|\.env|C:\\|Users\\/i;
const OTHER_PROJECT = /信息流|场记|小红书|刷图|出图|图片|照片|视频|艺人|陌生人|好朋友|中国|runpod|comfy|lora|\/feed\b|\bfeed\b|合租|租房/i;
// 只靠排除会漏，所以正文还必须真的在讲 HOA 这件事。
const ABOUT_HOA = /\bhoa\b|业主|董事会|董事|物业|协会|fretgone|reddit|帖子|导购|购物车|搜索框|罚款|维修|章程|会费|索赔|邻居|律师|法条|州法/i;

/** 档案按条存：“[时间] (领域:… 类型:…)”一行，后面是正文。只留和 HOA 产品有关、不含账号线索的条目。 */
export function publicWords(core: string): string[] {
  const entries = core.split(/\r?\n(?=\[20\d\d-\d\d-\d\dT)/).filter((e) => /^\[20\d\d-/.test(e));
  return entries.filter((e) => /领域:(产品|法律|价值观|业主心理|技术架构|开发|工作方式)/.test(e.split("\n")[0]) && !OFF_TOPIC.test(e) && !PRIVATE.test(e) && !OTHER_PROJECT.test(e) && ABOUT_HOA.test(e.slice(e.indexOf("\n")))).flatMap((e) => maskContacts(e).split(/\r?\n/));
}

let kept: { at: number; lines: string[] } | undefined;

export async function ownerWords(request: typeof fetch = fetch): Promise<string[]> {
  const token = process.env.XIA_MIND_TOKEN?.trim();
  if (!token) return [];
  if (kept && Date.now() - kept.at < FRESH) return kept.lines;
  try {
    const res = await request(URL_CORE, { headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github.raw+json", "user-agent": "app" }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`archive ${res.status}`);
    const text = await res.text();
    if (!text.startsWith("# jimmy")) throw new Error("archive looks wrong");
    kept = { at: Date.now(), lines: publicWords(text) };
  } catch (error) {
    console.warn("Owner words failed", error instanceof Error ? error.message.slice(0, 80) : "unknown");
    // 读不到就用上一份；十分钟内不再反复去敲。
    kept = { at: Date.now(), lines: kept?.lines ?? [] };
  }
  return kept.lines;
}
