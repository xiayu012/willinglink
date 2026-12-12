import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { recordIntake } from "@/workers/gmail/intake.mjs";

// 总收件口的网站侧入口（workers/gmail/intake.mjs）。出任何错都不影响用户。
export async function logIntake(m: { channel: string; text: string; sender?: string | null; sourceRef?: string | null }) {
  if (!m.text.trim() || !process.env.POSTGRES_URL) return;
  const sql = sqlClient();
  try {
    await recordIntake(sql, m);
  } finally {
    await sql.end().catch(() => {});
  }
}

/** MCP / A2A 请求里对方用自然语言写的内容（只记带文字的调用，握手和列工具不记）。 */
export function rpcText(body: unknown): string {
  const calls = Array.isArray(body) ? body : [body];
  return calls
    .map((c) => {
      const params = (c as { params?: { arguments?: unknown; message?: { parts?: { text?: string }[] } } })?.params;
      if (params?.arguments) return JSON.stringify(params.arguments);
      return (params?.message?.parts ?? []).map((p) => p.text ?? "").join(" ");
    })
    .join("\n")
    .trim();
}
