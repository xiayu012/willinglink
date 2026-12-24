import postgres from "postgres";
import { everyHomeKey } from "@/workers/gmail/every-home-link.mjs";

// 代码递上“问每一户”时，用 AI 自写信的主题拼成问句预填进 /owner-survey（2026-12-24 电脑串派活）。沿用查账信那套带签名的 key：
// 链接里只有编号和签名，主题存在库里现取（from-records.ts 认 OL: 开头）。
export const OWN_CHOICES = ["In favor", "Against", "I want to know more first"];

/** 称呼行写的是谁；董事会统一叫 the board。认不出（占位、没写）返回 ''。 */
function addressee(body: string): string {
  const line = /^[ \t>*]*(?:dear|to(?:\*{0,2}[ \t]*:)?|hello|hi)\b[\s*:]*([^\n]*)$/im.exec(body)?.[1] ?? "";
  if (/\bdirectors\b|\bboard\b(?!\s+(?:president|secretary|treasurer|chair))/i.test(line)) return "the board";
  const who = line.replace(/[*\s,:;.!]+$/g, "").replace(/^the\s+/i, "").trim();
  if (!who || who.length > 60 || /[[\]{}]|^(?:all|there|everyone|sir|madam)\b|sir or madam|whom it may/i.test(who)) return "";
  return /manage|company|president|secretary|treasurer|chair|committee|department|office|association|team/i.test(who) ? `the ${who}` : who;
}

/** 住户看到的问题：信的主题去掉“几号前答复”的尾巴，包成问句。 */
export function surveyQuestion(subject: string, body = ""): string {
  const title = subject.trim()
    .replace(/[\s.,;:(–—-]*\b(?:(?:a )?(?:written )?(?:answer|reply|response)s? (?:is )?(?:requested|needed|required|due)|(?:please )?(?:answer|reply|respond)(?: requested)?)\s+(?:by|before|within)\b.*$/i, "")
    .replace(/[\s.,;:–—-]+$/, "").slice(0, 200);
  const to = addressee(body) || (/^[ \t>*]*(?:dear|to|hello|hi)\b/im.test(body) ? "" : "the board");
  return title ? `Do you support sending this request${to ? ` to ${to}` : ""}: “${title}”?` : "";
}

/** 回带 key 的页面地址；没有主题、没有库或密钥时回 ''（按钮照旧走原来的“开始”）。 */
export async function ownSurveyHref(subject: string, body = ""): Promise<string> {
  const id = `OL:${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const key = everyHomeKey(id);
  const url = process.env.POSTGRES_URL?.trim();
  // ownLetter 认不出主题时给的那句当不了问题。
  const question = surveyQuestion(subject, body);
  if (!key || !url || !question || subject === "A written request") return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('own_survey', ${id}, ${JSON.stringify({ question })})`;
    return `/owner-survey?key=${key}`;
  } catch (e) {
    console.warn("own survey draft not saved", e instanceof Error ? e.message.slice(0, 120) : "unknown");
    return "";
  } finally {
    await sql.end().catch(() => {});
  }
}
