import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";
import type { Member } from "./rules";

const digest = (v: string) => createHash("sha256").update(v).digest("hex");
function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Meeting storage is unavailable");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

/** 返回 null 表示被限流（同一 IP 每天 3 次；同一发起邮箱每天 2 次）。 */
export async function createMeeting(emails: string[], meetingAt: Date, tz: string, ip: string) {
  const sql = db();
  const id = randomUUID();
  const verifyToken = randomBytes(32).toString("base64url");
  const day = new Date().toISOString().slice(0, 10);
  try {
    const [rate] = await sql<{ count: number }[]>`
      insert into fretgone.settlement_intake_rate (bucket, count) values (${digest(`meet:${ip}:${day}`)}, 1)
      on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count`;
    if (!rate || rate.count > 3) return null;
    const [recent] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.board_meeting
      where initiator_email=${emails[0]} and created_at > now() - interval '1 day'`;
    if (recent && recent.n >= 2) return null;
    await sql.begin(async (tx) => {
      await tx`insert into fretgone.board_meeting (id, initiator_email, meeting_at, tz, verify_hash)
        values (${id}, ${emails[0]}, ${meetingAt}, ${tz}, ${digest(verifyToken)})`;
      for (const email of emails) {
        // 每人的链接口令只在发通知时生成；这里先放一个占位哈希。
        await tx`insert into fretgone.board_meeting_member (meeting_id, email, token_hash) values (${id}, ${email}, ${digest(randomUUID())})`;
      }
    });
    return { id, verifyToken };
  } finally {
    await sql.end();
  }
}

/** 同一发起人、同一批邮箱，已经有一场还没开、没失败的会。emails 第一个是发起人。 */
export async function hasOpenMeeting(emails: string[]) {
  const sql = db();
  try {
    const rows = await sql`select 1 from fretgone.board_meeting b where b.initiator_email=${emails[0]} and b.status <> 'failed' and b.meeting_at > now()
      and (select string_agg(m.email, ' ' order by m.email collate "C") from fretgone.board_meeting_member m where m.meeting_id=b.id) = ${[...emails].sort().join(" ")} limit 1`;
    return rows.length > 0;
  } finally {
    await sql.end();
  }
}

/** 这个邮箱最新发起的那一场的编号。 */
export async function latestMeeting(email: string) {
  const sql = db();
  try {
    const [row] = await sql<{ id: string }[]>`select id::text as id from fretgone.board_meeting where initiator_email=${email} order by created_at desc limit 1`;
    return row?.id ?? "";
  } finally {
    await sql.end();
  }
}

/** 发起人确认：pending → sending 原子切换，同时为每位董事生成新的个人口令（只在内存里返回一次）。 */
export async function claimMeeting(id: string, verifyToken: string) {
  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      // 钥匙两种：确认信链接里的那把，或发起人回 YES 时收信程序记下的那把（workers/gmail/meeting-yes.mjs）。
      const hash = digest(verifyToken);
      const [byReply] = await tx`select 1 from fretgone.funnel_event where flow='meeting_yes' and step='key' and ref=${id} and detail=${hash} limit 1`;
      const [row] = await tx<{ id: string; meeting_at: Date; tz: string }[]>`update fretgone.board_meeting set status='sending'
        where id=${id} and (verify_hash=${hash} or ${Boolean(byReply)}) and status='pending' returning id, meeting_at, tz`;
      if (!row) {
        const [known] = await tx<{ status: string }[]>`select status from fretgone.board_meeting where id=${id} and (verify_hash=${hash} or ${Boolean(byReply)})`;
        return known ? { kind: "already" as const, status: known.status } : null;
      }
      const members = await tx<{ email: string }[]>`select email from fretgone.board_meeting_member where meeting_id=${id} order by email`;
      const tokens: { email: string; token: string }[] = [];
      for (const m of members) {
        const token = randomBytes(24).toString("base64url");
        await tx`update fretgone.board_meeting_member set token_hash=${digest(token)} where meeting_id=${id} and email=${m.email}`;
        tokens.push({ email: m.email, token });
      }
      return { kind: "claimed" as const, meeting: row, tokens };
    });
  } finally {
    await sql.end();
  }
}

export async function finishScheduling(id: string, status: "scheduled" | "failed", meetUrl: string | null, viewKey: string | null = null, dial?: { phone?: string; pin?: string }) {
  const sql = db();
  try {
    await sql`update fretgone.board_meeting set status=${status}, meet_url=${meetUrl}, view_key=coalesce(${viewKey}, view_key), meet_phone=${dial?.phone ?? null}, meet_pin=${dial?.pin ?? null} where id=${id} and status='sending'`;
  } finally {
    await sql.end();
  }
}

export type MeetingView = {
  id: string; meeting_at: Date; tz: string; meet_url: string | null; package_key: string | null; status: string;
  me: Member; members: Member[];
};

const memberCols = "email, name, willing_signer, willing_secretary, vote, manager_choice, signed_name";

export async function loadByToken(token: string): Promise<MeetingView | null> {
  const sql = db();
  try {
    const [me] = await sql.unsafe<(Member & { meeting_id: string })[]>(
      `select meeting_id, ${memberCols} from fretgone.board_meeting_member where token_hash=$1`, [digest(token)]);
    if (!me) return null;
    const [m] = await sql<{ id: string; meeting_at: Date; tz: string; meet_url: string | null; meet_phone: string | null; meet_pin: string | null; package_key: string | null; status: string }[]>`
      select id, meeting_at, tz, meet_url, meet_phone, meet_pin, package_key, status from fretgone.board_meeting where id=${me.meeting_id}`;
    if (!m || m.status !== "scheduled") return null;
    const members = await sql.unsafe<Member[]>(`select ${memberCols} from fretgone.board_meeting_member where meeting_id=$1 order by email`, [m.id]);
    return { ...m, me, members: [...members] };
  } finally {
    await sql.end();
  }
}

export async function updateMember(token: string, patch: Partial<Pick<Member, "name" | "willing_signer" | "willing_secretary" | "vote" | "manager_choice" | "signed_name">>) {
  const sql = db();
  try {
    const set: Record<string, unknown> = { ...patch };
    if (patch.vote) set.voted_at = new Date();
    if (patch.signed_name) set.signed_at = new Date();
    await sql`update fretgone.board_meeting_member set ${sql(set)} where token_hash=${digest(token)}`;
  } finally {
    await sql.end();
  }
}

export async function setPackageKey(id: string, key: string) {
  const sql = db();
  try {
    await sql`update fretgone.board_meeting set package_key=${key} where id=${id} and package_key is null`;
  } finally {
    await sql.end();
  }
}

export const newViewKey = () => randomBytes(18).toString("base64url");
export const viewUrl = (key: string) => `${(process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "")}/board-meeting/s/${key}`;

/** 只读会议页：凭邮件里的口令查看，不需要个人身份。会后 30 天数据整体删除，页面随之消失。 */
export async function loadByViewKey(key: string) {
  const sql = db();
  try {
    const [m] = await sql<{ id: string; meeting_at: Date; tz: string; meet_url: string | null; meet_phone: string | null; meet_pin: string | null; package_key: string | null; status: string }[]>`
      select id, meeting_at, tz, meet_url, meet_phone, meet_pin, package_key, status from fretgone.board_meeting where view_key=${key}`;
    if (!m || m.status !== "scheduled") return null;
    const members = await sql.unsafe<Member[]>(`select ${memberCols} from fretgone.board_meeting_member where meeting_id=$1 order by email`, [m.id]);
    return { ...m, members: [...members] };
  } finally {
    await sql.end();
  }
}
