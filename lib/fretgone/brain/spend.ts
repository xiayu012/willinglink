import postgres from "postgres";

// 付费模型的每日上限和记账（fretgone.ai_spend），所有付费调用共用一个上限。
const DAILY_CAP_USD = 5;

let capChecked = 0;
let capHit = false;
/** 今天花到上限没有：五分钟查一次库，查不到就当没到。 */
export async function overCap(): Promise<boolean> {
  if (Date.now() - capChecked < 300_000) return capHit;
  capChecked = Date.now();
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return (capHit = false);
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    const [row] = await sql`select coalesce(sum(usd), 0)::float8 as usd from fretgone.ai_spend where day = ${day}`;
    capHit = Number(row?.usd || 0) >= DAILY_CAP_USD;
  } catch {
    capHit = false;
  } finally {
    await sql.end().catch(() => {});
  }
  return capHit;
}

/** 把付费线路花的钱记进每日花费表（接口在响应发出之后调用）。 */
export async function recordPaid(purpose: string, usd: number) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url || !(usd > 0)) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    await sql`insert into fretgone.ai_spend (day, purpose, usd) values (${day}, ${purpose}, ${usd})`;
  } catch (e) {
    console.warn("guide spend not recorded", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 让聪明模型按 JSON 回答一次。没钥匙、到了每日上限、出错都返回 null，由调用方退回小模型。花费记到这次请求的账上。 */
