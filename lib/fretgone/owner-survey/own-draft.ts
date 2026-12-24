import postgres from "postgres";
import { everyHomeKey } from "@/workers/gmail/every-home-link.mjs";

// 代码递上“问每一户”时，把 AI 自写信的主题当问题预填进 /owner-survey（2026-12-24 电脑串派活）。沿用查账信那套带签名的 key：
// 链接里只有编号和签名，主题存在库里现取（from-records.ts 认 OL: 开头）。
export const OWN_CHOICES = ["In favor", "Against", "I want to know more first"];

/** 回带 key 的页面地址；没有主题、没有库或密钥时回 ''（按钮照旧走原来的“开始”）。 */
export async function ownSurveyHref(subject: string): Promise<string> {
  const id = `OL:${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const key = everyHomeKey(id);
  const url = process.env.POSTGRES_URL?.trim();
  // ownLetter 认不出主题时给的那句当不了问题。
  if (!key || !url || !subject.trim() || subject === "A written request") return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('own_survey', ${id}, ${JSON.stringify({ question: subject.trim().slice(0, 200) })})`;
    return `/owner-survey?key=${key}`;
  } catch (e) {
    console.warn("own survey draft not saved", e instanceof Error ? e.message.slice(0, 120) : "unknown");
    return "";
  } finally {
    await sql.end().catch(() => {});
  }
}
