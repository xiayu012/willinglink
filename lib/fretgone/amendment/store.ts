import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";
import { lawFor, progress, thresholds, type SupportSummary } from "./law";

const digest = (v: string) => createHash("sha256").update(v).digest("hex");
export const normalizeUnit = (unit: string) => unit.toLowerCase().replace(/[^a-z0-9]/g, "");
export type Choice = "support" | "not_now" | "question";
export type CampaignInput = {
  ownerEmail: string; ownerName: string; boardEmail: string; community: string;
  state: string; title: string; proposal: string; totalUnits: number | null;
};

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Amendment storage is unavailable");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

/** 返回 null 表示被限流（同一 IP 每天 5 次；同一董事会邮箱每天 2 次）。 */
export async function createCampaign(input: CampaignInput, ip: string) {
  const sql = db();
  const id = randomUUID();
  const publicKey = randomBytes(18).toString("base64url");
  const ownerToken = randomBytes(32).toString("base64url");
  const verifyToken = randomBytes(32).toString("base64url");
  const day = new Date().toISOString().slice(0, 10);
  try {
    const [ipCount] = await sql<{ count: number }[]>`
      insert into fretgone.settlement_intake_rate (bucket, count) values (${digest(`amend:${ip}:${day}`)}, 1)
      on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count`;
    if (!ipCount || ipCount.count > 5) return null;
    const [recent] = await sql<{ n: number }[]>`
      select count(*)::int as n from fretgone.amendment_campaign
      where board_email = ${input.boardEmail} and created_at > now() - interval '1 day'`;
    if (recent && recent.n >= 2) return null;
    await sql`insert into fretgone.amendment_campaign
      (id,public_key,owner_hash,verify_hash,owner_email,owner_name,board_email,community,state,title,proposal,total_units)
      values (${id},${publicKey},${digest(ownerToken)},${digest(verifyToken)},${input.ownerEmail},${input.ownerName},${input.boardEmail},
      ${input.community},${input.state},${input.title},${input.proposal},${input.totalUnits})`;
    return { id, publicKey, ownerToken, verifyToken };
  } finally {
    await sql.end();
  }
}

export async function setMailState(id: string, state: "sending" | "sent" | "unknown" | "failed", threadId?: string) {
  const sql = db();
  try {
    await sql`update fretgone.amendment_campaign set mail_state=${state}, gmail_thread_id=coalesce(${threadId ?? null}, gmail_thread_id) where id=${id}`;
  } finally {
    await sql.end();
  }
}

type Row = {
  id: string; owner_name: string; community: string; state: string; title: string;
  proposal: string; total_units: number | null; mail_state: string;
};
const cols = "id,owner_name,community,state,title,proposal,total_units,mail_state";

export async function publicCampaign(publicKey: string) {
  const sql = db();
  try {
    const [row] = await sql.unsafe<Row[]>(`select ${cols} from fretgone.amendment_campaign where public_key=$1 and mail_state in ('sent','unknown')`, [publicKey]);
    return row ?? null;
  } finally {
    await sql.end();
  }
}

export async function summary(sql: ReturnType<typeof db>, id: string): Promise<SupportSummary> {
  const [r] = await sql<{ supporting: number; not_now: number; questions: number; units: number }[]>`
    select count(*) filter (where choice='support')::int as supporting,
           count(*) filter (where choice='not_now')::int as not_now,
           count(*) filter (where choice='question')::int as questions,
           count(*)::int as units
    from fretgone.amendment_response where campaign_id=${id}`;
  return { supporting: r?.supporting ?? 0, notNow: r?.not_now ?? 0, questions: r?.questions ?? 0, units: r?.units ?? 0 };
}

/** 一套房一票信号：同一套房再次回答会覆盖上一次。 */
export async function respond(publicKey: string, answer: { unit: string; name: string; choice: Choice }) {
  const sql = db();
  try {
    const [c] = await sql<Row[]>`select id,total_units,state from fretgone.amendment_campaign where public_key=${publicKey} and mail_state in ('sent','unknown')`;
    if (!c) return null;
    await sql`insert into fretgone.amendment_response (campaign_id,unit_key,unit,name,choice)
      values (${c.id},${normalizeUnit(answer.unit)},${answer.unit},${answer.name},${answer.choice})
      on conflict (campaign_id,unit_key) do update set name=excluded.name, unit=excluded.unit, choice=excluded.choice, updated_at=now()`;
    return { campaignId: c.id, progress: progress(thresholds(lawFor(c.state), c.total_units), await summary(sql, c.id)) };
  } finally {
    await sql.end();
  }
}

export type Milestone = "special" | "pass";
export type MilestoneCampaign = Claimed & { units: string[] };

/** 每个门槛只认领一次；认领成功才发通知，所以重复点击不会重复发信。 */
export async function claimMilestone(id: string, kind: Milestone): Promise<MilestoneCampaign | null> {
  const sql = db();
  try {
    const column = kind === "special" ? "special_notified_at" : "pass_notified_at";
    const [row] = await sql.unsafe<Claimed[]>(
      `update fretgone.amendment_campaign set ${column}=now() where id=$1 and ${column} is null
       returning id,public_key,owner_email,owner_name,board_email,community,state,title,proposal,total_units`,
      [id]
    );
    if (!row) return null;
    const units = await sql<{ unit: string }[]>`select unit from fretgone.amendment_response
      where campaign_id=${id} and choice='support' order by unit`;
    return { ...row, units: units.map((u) => u.unit) };
  } finally {
    await sql.end();
  }
}

export async function ownerView(id: string, ownerToken: string) {
  const sql = db();
  try {
    const [c] = await sql<(Row & { board_email: string })[]>`select id,owner_name,community,state,title,proposal,total_units,mail_state,board_email
      from fretgone.amendment_campaign where id=${id} and owner_hash=${digest(ownerToken)}`;
    if (!c) return null;
    return { campaign: c, progress: progress(thresholds(lawFor(c.state), c.total_units), await summary(sql, c.id)) };
  } finally {
    await sql.end();
  }
}

export type Claimed = {
  id: string; public_key: string; owner_email: string; owner_name: string; board_email: string;
  community: string; state: string; title: string; proposal: string; total_units: number | null;
};

/** 验证口令只能用一次：pending → sending 原子切换，重复点击拿到 "already"。 */
export async function claimVerification(id: string, verifyToken: string) {
  const sql = db();
  try {
    const [row] = await sql<Claimed[]>`update fretgone.amendment_campaign
      set verified_at = now(), mail_state = 'sending'
      where id=${id} and verify_hash=${digest(verifyToken)} and mail_state='pending'
      returning id,public_key,owner_email,owner_name,board_email,community,state,title,proposal,total_units`;
    if (row) return { kind: "claimed" as const, campaign: row };
    const [known] = await sql<{ mail_state: string }[]>`select mail_state from fretgone.amendment_campaign where id=${id} and verify_hash=${digest(verifyToken)}`;
    return known ? { kind: "already" as const, state: known.mail_state } : null;
  } finally {
    await sql.end();
  }
}
