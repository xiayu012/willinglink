// 第一只手：问一些人一件事，把每个人的回答收回来（jimmy 2026-12-27 同意：把一页页功能融成几只手，AI 自己拿起来用）。
// 问每一户或点名的几个人；选一个、签名、写一段话，或只通知不用回（none）；签名的能设够几份。原来“问每一户”那个轮子（2026-12-26）并在这里。
// 底下是现成的征询（lib/fretgone/owner-survey）：先只给发起人自己发一封，他点头之前别的人一个都不联系；收齐、够数或到期，结果回到这段对话。
// 这里只管：收信地址必须是他自己打过的（AI 不许编邮箱），缺什么如实退回去让 AI 去问。
export type Ask = { who?: unknown; list?: unknown; answer?: unknown; title?: unknown; what_they_read?: unknown; choices?: unknown; signatures_needed?: unknown; association?: unknown; their_name?: unknown; their_email?: unknown; last_day?: unknown; for_board?: unknown; statement_state?: unknown };
import { stateName } from "./state-name";

type Start = (body: Record<string, unknown>) => Promise<string>;

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const list = (v: unknown) => (Array.isArray(v) ? v : []).map((x) => line(x, 500)).filter(Boolean);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const DAYS = 14;

/** said：他自己说过的全部话（含邮件渠道已核验的寄件地址）。start：建草稿、给他自己发信那一步，回编号；填得不对时抛出说得明白的话。 */
export async function askHomes(ask: Ask, said: string, start: Start, now = new Date()): Promise<Record<string, unknown>> {
  const how = ask.answer === "sign" || ask.answer === "write" ? ask.answer : ask.answer === "none" ? "read" : "choose", named = ask.who === "named_people";
  const title = line(ask.title, 300), read = String(ask.what_they_read ?? "").trim().slice(0, 4000), choices = list(ask.choices), association = line(ask.association, 200);
  const name = line(ask.their_name, 100), email = line(ask.their_email, 254).toLowerCase(), people = list(ask.list);
  const missing = [!title && "title", how === "choose" && choices.length < 2 && "choices", (how === "sign" || how === "read") && !read && "what_they_read", !association && "association", !name && "their_name", !email && "their_email", !people.length && (named || ask.for_board === true ? "list" : "their own unit or address (their home only, no neighbor's; they pass a link on)")].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  // 给人签、给人读的正文里不能留着没填的空。
  const blank = /\[[^\]\n]{1,60}\]/.exec(`${title}\n${read}`)?.[0];
  if (blank) return { sent: false, error: `what they read still has a blank: ${blank}` };
  const heard = new Set((said.match(MAIL) ?? []).map((x) => x.toLowerCase()));
  const unheard = [email, ...people.flatMap((h) => h.match(MAIL) ?? [])].map((x) => x.toLowerCase()).filter((x) => !heard.has(x));
  if (unheard.length) return { sent: false, error: `they never gave this address: ${[...new Set(unheard)].slice(0, 3).join(", ")}` };
  // 证人陈述（法院或机关用）：州决定签名上面写什么、要不要公证（workers/gmail/statement-rules.mjs）。
  const wanted = how === "write" ? line(ask.statement_state, 40) : "";
  const statement = stateName(wanted) || undefined;
  if (wanted && !statement) return { sent: false, error: "statement_state is not a US state" };
  const day = /^\d{4}-\d{2}-\d{2}$/.test(line(ask.last_day, 10)) ? line(ask.last_day, 10) : new Date(now.getTime() + DAYS * 864e5).toISOString().slice(0, 10);
  try {
    // 截止算到那天晚上八点（加州）。
    await start({ question: title, background: read, ...(how === "choose" ? { options: choices.slice(0, 6).map((text) => ({ text })) } : { how }), ...(statement ? { statement } : {}), ...(how === "sign" && Number(ask.signatures_needed) > 0 ? { enough: Math.floor(Number(ask.signatures_needed)) } : {}), ...(named ? { named } : {}), hoaName: association, name, email, owners: people.join("\n"), closeAt: `${day}T20:00:00-08:00`, tz: "America/Los_Angeles", by: ask.for_board === true ? "board" : "owner" });
  } catch (e) {
    return { sent: false, error: e instanceof Error && e.name !== "PostgresError" ? e.message.slice(0, 200) : "could not save it just now" };
  }
  return { sent: false, waiting_for: `${name}'s yes; the email we just sent to ${email} says how to give it`, sent_to: email, ...(!named && ask.for_board !== true && people.length < 2 ? { link: how === "read" ? "after their yes they get a copy to print or forward" : "after their yes they get a link to pass on; neighbors add themselves" } : {}), ...(how === "sign" ? { signing: true } : {}), ...(how === "read" ? { notice: true } : {}), ...(statement ? { statements: "each writes on their own page, then prints it and signs; theirs and this person's page have the printable copy" } : {}), [named ? "people" : "homes"]: people.length, last_day: day };
}
