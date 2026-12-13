import "server-only";

import postgres from "postgres";
import { photoPromptOn } from "@/workers/gmail/emergency-repair.mjs";

// 紧急维修的公开页面和 AI 来电回调用的数据库读写。页面上不出现任何人的邮箱。
export function sqlClient() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("no database");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

export type PublicPlan = { reference: string; community: string | null; definition: string; vendors: string[]; cap: number | null };

/** 业主报修页：只给生效中的方案。 */
export async function loadActivePlan(reference: string): Promise<PublicPlan | null> {
  const sql = sqlClient();
  try {
    const [row] = await sql<PublicPlan[]>`select reference, community, definition, vendors, cap from fretgone.emergency_plan where reference=${reference} and status='active'`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

/** 需求 #9：报修页要不要提醒业主附照片（开关 fr_9_attach_photo_report）。查不到就当没开。 */
export async function loadPhotoPrompt(reference: string): Promise<boolean> {
  const sql = sqlClient();
  try {
    return Boolean(await photoPromptOn(sql, reference));
  } finally {
    await sql.end();
  }
}

export type ConsentRow = {
  token: string; plan_ref: string; role: "vendor" | "director"; name: string | null; phone: string; consent_text: string;
  granted_at: Date | null; revoked_at: Date | null; community: string | null;
};

export async function loadConsent(token: string): Promise<ConsentRow | null> {
  const sql = sqlClient();
  try {
    const [row] = await sql<ConsentRow[]>`select c.token, c.plan_ref, c.role, c.name, c.phone, c.consent_text, c.granted_at, c.revoked_at, p.community
      from fretgone.call_consent c join fretgone.emergency_plan p on p.reference = c.plan_ref where c.token=${token}`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

/** 同意 / 停止：记下时间、IP、浏览器。同意的文字以库里存的原文为准（页面就是照它显示的）。 */
export async function recordConsent(token: string, action: "grant" | "stop", ip: string, userAgent: string) {
  const sql = sqlClient();
  try {
    if (action === "grant") {
      await sql`update fretgone.call_consent set granted_at=now(), ip=${ip.slice(0, 100)}, user_agent=${userAgent.slice(0, 300)}, revoked_at=null, revoked_how=null where token=${token}`;
    } else {
      await sql`update fretgone.call_consent set revoked_at=now(), revoked_how='consent page' where token=${token} and revoked_at is null`;
    }
  } finally {
    await sql.end();
  }
}
