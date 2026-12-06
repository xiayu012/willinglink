import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";

export const uploadLimit = 4 * 1024 * 1024;
export const uploadCount = 6;
export const mailbox = (process.env.GOOGLE_GMAIL_WATCHED_ADDRESS || "contact@fretgone.com").trim();
export const digest = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");

export type Evidence = { id: string; name: string; type: string; bytes: Buffer };
export type Mail = { gmail_message_id: string; party: "owner" | "hoa"; rfc_message_id: string | null; subject: string; body: string; received_at: Date };
export type Offer = { cents: number; scope: string; paymentDue: string; repairResponsibility: string; code: string };
export type Draft = { to: string; subject: string; text: string; version: number };
export type CaseData = {
  ownerVerified?: boolean;
  verifyHash?: string;
  verifyAt?: string;
  analysis?: import("./analysis").SettlementAnalysis;
  researchLeads?: import("./research").SettlementResearchLead[];
  researchStatus?: import("./research").SettlementResearchStatus;
  ownerNotes?: { id: string; text: string; at: string }[];
  offer?: Offer;
  draft?: Draft;
  agreement?: string;
  envelopeId?: string;
  sendState?: "sending" | "sent" | "unknown";
  pendingMail?: { messageId: string; offerCode: string; draft: Draft };
  sentMail?: { id: string; subject: string; body: string; at: string }[];
  sendingAgreement?: boolean;
  signingTransaction?: string;
  lastSigningIssue?: "declined" | "voided";
  priorEnvelopes?: { id: string; status: "declined" | "voided"; at: string; agreement?: string }[];
  sentOfferCode?: string;
  signedAt?: string;
  signedAgreementFileId?: string;
  paidAt?: string;
};
export type CaseRecord = {
  id: string;
  owner_email: string;
  hoa_email: string | null;
  forward_key: string;
  state: string;
  summary: string;
  version: number;
  gmail_thread_id: string | null;
  data: CaseData;
};

export function settlementDb() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Settlement storage is unavailable");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

export function forwardAddress(forwardKey: string) {
  const at = mailbox.lastIndexOf("@");
  return `${mailbox.slice(0, at)}+settlement-${forwardKey}${mailbox.slice(at)}`;
}

export async function readFiles(form: FormData): Promise<Evidence[]> {
  const files = form.getAll("files");
  const result: Evidence[] = [];
  let total = 0;
  if (files.length > uploadCount) throw new RangeError("Upload up to six files at a time.");
  for (const file of files) {
    if (typeof file === "string" || !file.size) throw new RangeError("Choose a file to upload.");
    total += file.size;
    if (total > uploadLimit) throw new RangeError("Uploads must total 4 MB or less.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const name = file.name.replace(/[\x00-\x1f\x7f]/g, "").slice(0, 180);
    const type = evidenceType(bytes, name);
    if (!type) throw new RangeError("Use a PDF, JPEG, PNG, WebP, email (.eml), or UTF-8 text (.txt) file.");
    result.push({ id: randomUUID(), name, type, bytes });
  }
  return result;
}

export function evidenceType(bytes: Buffer, name: string) {
  if (bytes.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (/\.eml$/i.test(name) && /^(?:from|date|subject|received|mime-version):/im.test(bytes.subarray(0, 4096).toString())) return "message/rfc822";
  if (/\.txt$/i.test(name) && !bytes.includes(0)) {
    try {
      if (new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim()) return "text/plain";
    } catch {
      return null;
    }
  }
  return null;
}

type Sql = ReturnType<typeof settlementDb>;
export async function insertEvidence(sql: { unsafe: Sql["unsafe"] }, caseId: string, files: Evidence[]) {
  for (const file of files) {
    await sql.unsafe(
      "insert into fretgone.settlement_evidence (id,case_id,name,type,original,digest) values ($1,$2,$3,$4,$5,$6) on conflict (case_id,digest) do nothing",
      [file.id, caseId, file.name, file.type, file.bytes, digest(file.bytes)]
    );
  }
}

export async function createCase(input: { email: string; hoaEmail?: string; state: string; summary: string }, files: Evidence[], ip: string) {
  const sql = settlementDb();
  const id = randomUUID();
  const accessToken = randomBytes(32).toString("base64url");
  const forwardKey = randomBytes(16).toString("hex");
  const bucket = digest(`${ip}:${new Date().toISOString().slice(0, 10)}`);
  try {
    const [counter] = await sql<{ count: number }[]>`
      insert into fretgone.settlement_intake_rate (bucket, count) values (${bucket}, 1)
      on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count
    `;
    if (!counter || counter.count > 8) return null;
    await sql.begin(async (tx) => {
      await tx`insert into fretgone.settlement_case (id,access_hash,forward_key,owner_email,hoa_email,state,summary)
        values (${id},${digest(accessToken)},${forwardKey},${input.email},${input.hoaEmail || null},${input.state},${input.summary})`;
      await insertEvidence(tx, id, files);
    });
    return { caseId: id, accessToken };
  } finally {
    await sql.end();
  }
}

export async function findCase(sql: Sql, id: string, token: string) {
  const [row] = await sql<CaseRecord[]>`select id,owner_email,hoa_email,forward_key,state,summary,version,gmail_thread_id,data
    from fretgone.settlement_case where id=${id} and access_hash=${digest(token)}`;
  return row;
}

export function acceptedOffer(record: CaseRecord, mail: Mail[]) {
  const { offer, sentOfferCode } = record.data;
  if (!offer || offer.code !== sentOfferCode) return false;
  const latest = mail.findLast((item) => item.party === "hoa");
  return latest?.body.trim().split(/\r?\n/, 1)[0]?.trim().toUpperCase() === `ACCEPT ${offer.code}`;
}
