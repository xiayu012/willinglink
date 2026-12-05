import "server-only";

import postgres from "postgres";
import type {
  InspectionResult,
  QuestionSnapshot,
  TypedAnswer,
} from "./types";

/**
 * Narrow persistence layer. Only derived findings, standards metadata,
 * timestamps, and the image hash are stored. Raw photos never reach this
 * module, Vercel Blob, or the database.
 */

export type StoredReport = {
  publicToken: string;
  createdAt: string;
  imageSha256: string;
  standardIds: string[];
  standardVersions: Record<string, string>;
  promptVersion: string;
  model: string;
  result: InspectionResult;
  answers: TypedAnswer[];
  questions: QuestionSnapshot[];
};

export type NewReport = Omit<StoredReport, "publicToken" | "createdAt"> & {
  publicToken: string;
  /**
   * Computed by the API from the original bytes + standards + prompt + model
   * (`inspectionCacheKey`). Stored as the unique idempotency key.
   */
  cacheKey: string;
};

type Sql = ReturnType<typeof postgres>;

function sqlFor(postgresUrl: string): Sql {
  return postgres(postgresUrl, { max: 1, idle_timeout: 20 });
}

/**
 * Fixed-window counter. Returns true when the call is allowed.
 * A failed counter is treated as "denied" by the caller, never as unlimited.
 */
export async function consumeRateLimit(args: {
  postgresUrl: string;
  bucketKey: string;
  windowStart: Date;
  limit: number;
}): Promise<{ allowed: boolean; count: number }> {
  const sql = sqlFor(args.postgresUrl);
  try {
    const rows = await sql<{ count: number }[]>`
      insert into fretgone.visual_inspection_rate_limit
        (bucket_key, window_start, count)
      values (${args.bucketKey}, ${args.windowStart}, 1)
      on conflict (bucket_key, window_start)
      do update set count = fretgone.visual_inspection_rate_limit.count + 1
      returning count
    `;
    const count = Number(rows[0]?.count ?? args.limit + 1);
    return { allowed: count <= args.limit, count };
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function findReportByCacheKey(
  postgresUrl: string,
  cacheKey: string
): Promise<StoredReport | null> {
  const sql = sqlFor(postgresUrl);
  try {
    const rows = await sql<ReportRow[]>`
      select public_token, created_at, image_sha256, standard_ids,
             standard_versions, prompt_version, model, result, answers, questions
      from fretgone.visual_inspection_report
      where cache_key = ${cacheKey}
      limit 1
    `;
    return rows[0] ? mapRow(rows[0]) : null;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

/**
 * Idempotent save: the cache key (image hash + standards + prompt + model) is
 * unique, so the same still and same contract reuse the first report.
 */
export async function saveReport(
  postgresUrl: string,
  report: NewReport
): Promise<StoredReport> {
  const sql = sqlFor(postgresUrl);
  try {
    const inserted = await sql<{ public_token: string }[]>`
      insert into fretgone.visual_inspection_report
        (public_token, image_sha256, standard_ids, standard_versions,
         prompt_version, model, cache_key, result, answers, questions)
      values (
        ${report.publicToken},
        ${report.imageSha256},
        ${report.standardIds},
        ${sql.json(report.standardVersions)},
        ${report.promptVersion},
        ${report.model},
        ${report.cacheKey},
        ${sql.json(report.result)},
        ${sql.json(report.answers)},
        ${sql.json(report.questions)}
      )
      on conflict (cache_key) do nothing
      returning public_token
    `;
    if (inserted[0]) {
      const stored = await sql<ReportRow[]>`
        select public_token, created_at, image_sha256, standard_ids,
               standard_versions, prompt_version, model, result, answers
        from fretgone.visual_inspection_report
        where public_token = ${inserted[0].public_token}
      `;
      if (stored[0]) return mapRow(stored[0]);
    }

    const existing = await sql<ReportRow[]>`
      select public_token, created_at, image_sha256, standard_ids,
             standard_versions, prompt_version, model, result, answers, questions
      from fretgone.visual_inspection_report
      where cache_key = ${report.cacheKey}
      limit 1
    `;
    if (!existing[0]) {
      throw new Error("report row vanished after insert");
    }
    return mapRow(existing[0]);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function readReportByToken(
  postgresUrl: string,
  publicToken: string
): Promise<StoredReport | null> {
  const sql = sqlFor(postgresUrl);
  try {
    const rows = await sql<ReportRow[]>`
      select public_token, created_at, image_sha256, standard_ids,
             standard_versions, prompt_version, model, result, answers, questions
      from fretgone.visual_inspection_report
      where public_token = ${publicToken}
      limit 1
    `;
    return rows[0] ? mapRow(rows[0]) : null;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

type ReportRow = {
  public_token: string;
  created_at: Date | string;
  image_sha256: string;
  standard_ids: string[];
  standard_versions: Record<string, string> | string;
  prompt_version: string;
  model: string;
  result: InspectionResult | string;
  answers: TypedAnswer[] | string;
  questions: QuestionSnapshot[] | string;
};

function mapRow(row: ReportRow): StoredReport {
  return {
    publicToken: row.public_token,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    imageSha256: row.image_sha256,
    standardIds: row.standard_ids,
    standardVersions: parseJson(row.standard_versions, {}),
    promptVersion: row.prompt_version,
    model: row.model,
    result: parseJson(row.result, null as unknown as InspectionResult),
    answers: parseJson(row.answers, []),
    questions: parseJson(row.questions, []),
  };
}

function parseJson<T>(value: T | string, fallback: T): T {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
