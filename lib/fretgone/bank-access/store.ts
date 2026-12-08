import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";
import type { BankAccessFields } from "./documents";

const digest = (v: string) => createHash("sha256").update(v).digest("hex");
function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Bank access storage is unavailable");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

/** 返回 null 表示被限流（同一 IP 每天 10 份）。 */
export async function createPackage(fields: BankAccessFields, ip: string) {
  const sql = db();
  const id = randomUUID();
  const publicKey = randomBytes(18).toString("base64url");
  const day = new Date().toISOString().slice(0, 10);
  try {
    const [rate] = await sql<{ count: number }[]>`
      insert into fretgone.settlement_intake_rate (bucket, count) values (${digest(`bank:${ip}:${day}`)}, 1)
      on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count`;
    if (!rate || rate.count > 10) return null;
    await sql`insert into fretgone.bank_access_package (id, public_key, fields) values (${id}, ${publicKey}, ${sql.json(fields)})`;
    return { publicKey };
  } finally {
    await sql.end();
  }
}

export type Loaded = { id: string; fields: BankAccessFields; confirmations: { name: string; title: string; created_at: Date }[] };

export async function loadPackage(publicKey: string): Promise<Loaded | null> {
  const sql = db();
  try {
    const [row] = await sql<{ id: string; fields: BankAccessFields }[]>`select id, fields from fretgone.bank_access_package where public_key=${publicKey}`;
    if (!row) return null;
    const confirmations = await sql<Loaded["confirmations"]>`
      select name, title, created_at from fretgone.bank_access_confirmation where package_id=${row.id} order by created_at`;
    return { id: row.id, fields: row.fields, confirmations: [...confirmations] };
  } finally {
    await sql.end();
  }
}

/** 同一个名字只记一次（大小写、空格不敏感）；最多 15 位董事。 */
export async function addConfirmation(publicKey: string, name: string, title: string) {
  const sql = db();
  try {
    const [pkg] = await sql<{ id: string }[]>`select id from fretgone.bank_access_package where public_key=${publicKey}`;
    if (!pkg) return "missing" as const;
    const [n] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.bank_access_confirmation where package_id=${pkg.id}`;
    if (n && n.n >= 15) return "full" as const;
    const key = name.toLowerCase().replace(/\s+/g, " ").trim();
    const rows = await sql`insert into fretgone.bank_access_confirmation (package_id, name_key, name, title)
      values (${pkg.id}, ${key}, ${name}, ${title}) on conflict do nothing returning name`;
    return rows.length ? ("ok" as const) : ("duplicate" as const);
  } finally {
    await sql.end();
  }
}
