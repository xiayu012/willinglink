import "server-only";

// 网费是 Pimlico 垫的，钱是老板充在那边的（2026-12-21 充了 $5）。垫不动了，所有付款、提现都会停：
// 认出这种错就给老板发一封邮件（最多 6 小时一封），页面上告诉用户“暂停一下，钱没动”。
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { db } from "../person";

/**
 * Pimlico 余额不够、或者钥匙不认。只认它这几句话：用户自己钱不够之类的错不算，
 * 那些照旧按“没成，再试一次”处理。（2026-12-21 真碰到过的原话：Insufficient Pimlico balance）
 */
export const feesStuck = (error: unknown) =>
  /pimlico balance|invalid api key|api key is (invalid|missing)/i.test(
    String((error as Error)?.message ?? error)
  );

const EVERY = "6 hours";

export async function tellOwner(error: unknown) {
  if (!feesStuck(error)) {
    return;
  }
  const to = (
    process.env.STREAM_ALERT_EMAIL ||
    process.env.GOOGLE_GMAIL_WATCHED_ADDRESS ||
    ""
  ).trim();
  if (!to) {
    return;
  }
  const sql = db();
  try {
    // 记在 stream.helper 里（kind = 'alert'），几台服务器一起算，6 小时只发一封
    const [fresh] = await sql<{ id: string }[]>`
      insert into stream.helper (visitor, kind, text)
      select 'system', 'alert', ${String((error as Error)?.message ?? error).slice(0, 300)}
      where not exists (select 1 from stream.helper
        where kind = 'alert' and created_at > now() - ${EVERY}::interval)
      returning id::text`;
    if (!fresh) {
      return;
    }
    await sendGmailMessage({
      to: [to],
      subject: "WillingLink: payments are paused (network fees)",
      text: [
        "Pimlico stopped paying network fees, so downloads, picture fees and cash outs on willinglink.com are paused.",
        "",
        "Most likely the Pimlico balance ran out. Add money at https://dashboard.pimlico.io/billing/payment-methods",
        "",
        `What Pimlico said: ${String((error as Error)?.message ?? error).slice(0, 300)}`,
        "",
        "You'll get at most one of these every 6 hours.",
      ].join("\n"),
    });
  } catch (problem) {
    console.error("[stream/alert]", (problem as Error).message);
  } finally {
    await sql.end();
  }
}
