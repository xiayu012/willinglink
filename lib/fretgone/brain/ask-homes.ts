// 问每一户：交到网站 AI 手里的第二个办事的轮子（jimmy 2026-12-26 批准）。它在聊天里问齐了就能发起，不用先打开页面。
// 底下是现成的征询（lib/fretgone/owner-survey）：先只给发起人自己发一封，他点头之前别的住户一个都不联系。
// 这里只管：收信地址必须是他自己打过的（AI 不许编邮箱），缺什么如实退回去让 AI 去问。
export type Ask = { question?: unknown; choices?: unknown; association?: unknown; their_name?: unknown; their_email?: unknown; homes?: unknown; last_day?: unknown; for_board?: unknown };
type Start = (body: Record<string, unknown>) => Promise<string>;

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const list = (v: unknown) => (Array.isArray(v) ? v : []).map((x) => line(x, 500)).filter(Boolean);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const DAYS = 14;

/** said：他自己说过的全部话（含邮件渠道已核验的寄件地址）。start：建草稿、给他自己发信那一步，回编号；填得不对时抛出说得明白的话。 */
export async function askHomes(ask: Ask, said: string, start: Start, now = new Date()): Promise<Record<string, unknown>> {
  const question = line(ask.question, 300), choices = list(ask.choices), association = line(ask.association, 200);
  const name = line(ask.their_name, 100), email = line(ask.their_email, 254).toLowerCase(), homes = list(ask.homes);
  const missing = [!question && "question", choices.length < 2 && "choices", !association && "association", !name && "their_name", !email && "their_email", !homes.length && "homes"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const heard = new Set((said.match(MAIL) ?? []).map((x) => x.toLowerCase()));
  const unheard = [email, ...homes.flatMap((h) => h.match(MAIL) ?? [])].map((x) => x.toLowerCase()).filter((x) => !heard.has(x));
  if (unheard.length) return { sent: false, error: `they never gave this address: ${[...new Set(unheard)].slice(0, 3).join(", ")}` };
  const day = /^\d{4}-\d{2}-\d{2}$/.test(line(ask.last_day, 10)) ? line(ask.last_day, 10) : new Date(now.getTime() + DAYS * 864e5).toISOString().slice(0, 10);
  try {
    // 截止算到那天晚上八点（加州）。
    await start({ question, options: choices.slice(0, 6).map((text) => ({ text })), hoaName: association, name, email, owners: homes.join("\n"), closeAt: `${day}T20:00:00-08:00`, tz: "America/Los_Angeles", by: ask.for_board === true ? "board" : "owner" });
  } catch (e) {
    return { sent: false, error: e instanceof Error && e.name !== "PostgresError" ? e.message.slice(0, 200) : "could not save it just now" };
  }
  return { sent: false, waiting_for: `${name}'s yes; the email we just sent to ${email} says how to give it`, homes: homes.length, last_day: day };
}
