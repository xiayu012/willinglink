import postgres from "postgres";

// 付费调用的记账（fretgone.ai_spend）。老板 2026-12-21：五美元的限制彻底去掉，余额花完网关自己停。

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
