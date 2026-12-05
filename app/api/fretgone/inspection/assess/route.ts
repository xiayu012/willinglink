import { z } from "zod";

import {
  AssessmentError,
  runFinalAssessment,
} from "@/lib/fretgone/inspection/assess";
import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import {
  imageSha256,
  inspectionCacheKey,
  isAllowedImageMime,
  readImageDimensions,
} from "@/lib/fretgone/inspection/image";
import {
  DAY_MS,
  HOUR_MS,
  INSPECTION_LIMITS,
} from "@/lib/fretgone/inspection/limits";
import { ASSESSMENT_PROMPT_VERSION } from "@/lib/fretgone/inspection/prompt";
import { readBoundedJson } from "@/lib/fretgone/inspection/request";
import {
  selectStandards,
  standardsVersionSignature,
} from "@/lib/fretgone/inspection/registry";
import {
  consumeRateLimit,
  findReportByCacheKey,
  saveReport,
  type StoredReport,
} from "@/lib/fretgone/inspection/store";
import { createReportToken } from "@/lib/fretgone/inspection/token";
import { verifyEvidenceReceipt } from "@/lib/fretgone/inspection/tools/receipts";
import type {
  InspectionEvidence,
  SignedInspectionEvidence,
} from "@/lib/fretgone/inspection/tools/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const assessRequestSchema = z.object({
  imageBase64: z.string().min(32),
  mimeType: z.string().min(1).max(64),
  standardIds: z.array(z.string().min(1).max(64)).max(8).optional(),
  objectiveQuestion: z.string().trim().min(4).max(600).optional(),
  evidenceReceipts: z.array(z.unknown()).max(8).optional(),
});

export async function POST(request: Request) {
  const config = inspectionConfig();
  if (!config.available || !config.apiKey || !config.postgresUrl) {
    return Response.json(
      {
        error: "inspection_unavailable",
        message: config.unavailableReason ?? "Inspection is unavailable.",
      },
      { status: 503 }
    );
  }

  const bodyResult = await readBoundedJson(
    request,
    INSPECTION_LIMITS.maxRequestBodyBytes
  );
  if (bodyResult.error === "too_large") {
    return Response.json(
      { error: "image_too_large", message: "That photo is too large." },
      { status: 413 }
    );
  }
  if (bodyResult.error || !bodyResult.value) {
    return Response.json(
      { error: "invalid_json", message: "The request could not be read." },
      { status: 400 }
    );
  }
  const parsed = assessRequestSchema.safeParse(bodyResult.value);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_request", message: "The request was not valid." },
      { status: 400 }
    );
  }

  if (!isAllowedImageMime(parsed.data.mimeType)) {
    return Response.json(
      {
        error: "unsupported_image_type",
        message: "Use a JPEG, PNG, or WebP photo.",
      },
      { status: 415 }
    );
  }

  const base64 = stripDataUrl(parsed.data.imageBase64);
  const estimatedBytes = Math.ceil((base64.length * 3) / 4);
  if (
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
    estimatedBytes > INSPECTION_LIMITS.maxImageBytes + 4
  ) {
    return Response.json(
      { error: "image_invalid", message: "The photo could not be read." },
      { status: 400 }
    );
  }

  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0 || bytes.length > INSPECTION_LIMITS.maxImageBytes) {
    return Response.json(
      { error: "image_too_large", message: "That photo is too large." },
      { status: 413 }
    );
  }

  const dimensions = readImageDimensions(bytes, parsed.data.mimeType);
  if (
    !dimensions ||
    dimensions.width < INSPECTION_LIMITS.minDimension ||
    dimensions.height < INSPECTION_LIMITS.minDimension ||
    dimensions.width > INSPECTION_LIMITS.maxDimension ||
    dimensions.height > INSPECTION_LIMITS.maxDimension
  ) {
    return Response.json(
      {
        error: "image_dimensions",
        message:
          "The photo must be at least 320×320 and no larger than 8192×8192.",
      },
      { status: 400 }
    );
  }

  const standards = selectStandards(parsed.data.standardIds);
  if (standards.length === 0) {
    return Response.json(
      {
        error: "no_standards",
        message: "No inspection standard was available.",
      },
      { status: 400 }
    );
  }

  const evidenceReceipts = parsed.data.evidenceReceipts ?? [];
  if (
    evidenceReceipts.some(
      (receipt) => !verifyEvidenceReceipt(receipt, config.apiKey!)
    )
  ) {
    return Response.json(
      {
        error: "invalid_evidence_receipt",
        message: "Tool evidence could not be verified.",
      },
      { status: 400 }
    );
  }
  const evidence = evidenceReceipts.map(
    (receipt) => (receipt as SignedInspectionEvidence).evidence
  );
  const contextSignature = JSON.stringify({
    question: parsed.data.objectiveQuestion ?? "",
    evidence: evidenceReceipts,
  });

  const ip = clientIp(request);
  const now = Date.now();
  try {
    const hourly = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: `assess-ip:${ip}`,
      windowStart: new Date(Math.floor(now / HOUR_MS) * HOUR_MS),
      limit: INSPECTION_LIMITS.assessmentsPerHourPerIp,
    });
    const daily = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: "assess-global",
      windowStart: new Date(Math.floor(now / DAY_MS) * DAY_MS),
      limit: INSPECTION_LIMITS.assessmentsPerDayGlobal,
    });
    if (!hourly.allowed || !daily.allowed) {
      return Response.json(
        {
          error: "rate_limited",
          message: "Too many inspections right now. Try again later.",
        },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }
  } catch (error) {
    console.error("[fretgone/inspection/assess] rate-limit failure", error);
    return Response.json(
      {
        error: "inspection_unavailable",
        message: "Inspection is temporarily unavailable.",
      },
      { status: 503 }
    );
  }

  const standardSignature = standardsVersionSignature(standards);
  const cacheKey = inspectionCacheKey({
    bytes,
    standardSignature,
    promptVersion: ASSESSMENT_PROMPT_VERSION,
    model: config.decisionsModel,
    contextSignature,
  });

  try {
    const existing = await findReportByCacheKey(config.postgresUrl, cacheKey);
    if (existing) {
      return reportResponse(existing, true);
    }
  } catch (error) {
    console.error("[fretgone/inspection/assess] cache lookup failure", error);
    return Response.json(
      {
        error: "inspection_unavailable",
        message: "Inspection is temporarily unavailable.",
      },
      { status: 503 }
    );
  }

  try {
    const assessment = await runFinalAssessment({
      config,
      bytes,
      mimeType: parsed.data.mimeType,
      standards,
      objectiveQuestion: parsed.data.objectiveQuestion,
      evidence: evidence as InspectionEvidence[],
    });
    const report = await saveReport(config.postgresUrl, {
      publicToken: createReportToken(),
      cacheKey,
      imageSha256: imageSha256(bytes),
      standardIds: standards.map((standard) => standard.id),
      standardVersions: Object.fromEntries(
        standards.map((standard) => [standard.id, standard.version])
      ),
      promptVersion: assessment.promptVersion,
      model: assessment.model,
      result: assessment.result,
      answers: assessment.answers,
      questions: standards.flatMap((standard) =>
        standard.questions.map((question) => ({
          id: question.id,
          standardId: question.standardId,
          criterionId: question.criterionId,
          prompt: question.prompt,
          choices: question.choices,
          role: question.role,
        }))
      ),
    });
    return reportResponse(report, false);
  } catch (error) {
    if (error instanceof AssessmentError) {
      console.error(
        "[fretgone/inspection/assess] assessment failed",
        error.message
      );
      return Response.json(
        {
          error: "assessment_failed",
          message:
            "The photo could not be assessed right now. Please try again.",
        },
        { status: 502 }
      );
    }
    console.error("[fretgone/inspection/assess] unexpected failure", error);
    return Response.json(
      {
        error: "inspection_unavailable",
        message: "Inspection is temporarily unavailable.",
      },
      { status: 503 }
    );
  }
}

function reportResponse(stored: StoredReport, cached: boolean) {
  return Response.json(
    {
      cached,
      result: stored.result,
      promptVersion: stored.promptVersion,
      model: stored.model,
      reportUrl: `/inspection/report/${stored.publicToken}`,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

function stripDataUrl(value: string): string {
  const comma = value.indexOf(",");
  if (value.startsWith("data:") && comma !== -1) {
    return value.slice(comma + 1);
  }
  return value;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
