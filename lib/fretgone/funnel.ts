import "server-only";

import postgres from "postgres";

// 流程检查点：只记"哪一步、哪个会议/文件、何时"，不记个人信息。写失败不影响主流程。
export async function recordStep(flow: string, step: string, ref?: string | null, detail?: string | null, vid?: string | null) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) values (${flow}, ${step}, ${ref ?? null}, ${detail ?? null}, ${vid ?? null})`;
  } catch {
    // 忽略
  } finally {
    await sql.end().catch(() => {});
  }
}
