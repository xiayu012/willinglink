import { z } from "zod";

import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import {
  DAY_MS,
  HOUR_MS,
  INSPECTION_LIMITS,
} from "@/lib/fretgone/inspection/limits";
import { consumeRateLimit } from "@/lib/fretgone/inspection/store";
import { decodeVin } from "@/lib/fretgone/inspection/tools/nhtsa-vin";
import { isAllowedInspectionToolName } from "@/lib/fretgone/inspection/tools/registry";
import { signEvidence } from "@/lib/fretgone/inspection/tools/receipts";
import { searchReferences } from "@/lib/fretgone/inspection/tools/google-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const requestSchema = z
  .object({
    name: z.string().min(1).max(64),
    args: z.record(z.string(), z.unknown()),
  })
  .strict();
const vinArgsSchema = z
  .object({
    vin: z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/i),
    modelYear: z
      .number()
      .int()
      .min(1981)
      .max(new Date().getUTCFullYear() + 1)
      .optional(),
  })
  .strict();
const searchArgsSchema = z
  .object({
    query: z.string().trim().min(4).max(300),
  })
  .strict();

export async function POST(request: Request) {
  const config = inspectionConfig();
  if (!config.available || !config.apiKey || !config.postgresUrl) {
    return Response.json({ error: "inspection_unavailable" }, { status: 503 });
  }
  const raw = await request.text();
  if (raw.length > 8_000)
    return Response.json({ error: "request_too_large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(json);
  if (!parsed.success || !isAllowedInspectionToolName(parsed.data.name)) {
    return Response.json({ error: "tool_not_registered" }, { status: 400 });
  }

  const now = Date.now();
  try {
    const hourly = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: `tool:${clientIp(request)}`,
      windowStart: new Date(Math.floor(now / HOUR_MS) * HOUR_MS),
      limit: 30,
    });
    const daily = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: "tool-global",
      windowStart: new Date(Math.floor(now / DAY_MS) * DAY_MS),
      limit: INSPECTION_LIMITS.assessmentsPerDayGlobal * 4,
    });
    if (!hourly.allowed || !daily.allowed)
      return Response.json({ error: "rate_limited" }, { status: 429 });
  } catch (error) {
    console.error("[inspection/tools] rate limit failed", error);
    return Response.json({ error: "inspection_unavailable" }, { status: 503 });
  }

  try {
    const evidence =
      parsed.data.name === "decode_vehicle_vin"
        ? await (async () => {
            const args = vinArgsSchema.parse(parsed.data.args);
            return decodeVin(args.vin, args.modelYear);
          })()
        : await (async () => {
            const args = searchArgsSchema.parse(parsed.data.args);
            return searchReferences(config, args.query);
          })();
    return Response.json(
      {
        output: {
          summary: evidence.summary,
          facts: evidence.facts,
          sources: evidence.sources,
          queriedAt: evidence.queriedAt,
          limitations: evidence.limitations,
        },
        receipt: signEvidence(evidence, config.apiKey),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The registered tool failed.";
    return Response.json(
      { error: "tool_failed", message: message.slice(0, 240) },
      { status: 422 }
    );
  }
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}
