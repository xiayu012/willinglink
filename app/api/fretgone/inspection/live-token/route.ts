import { inspectionConfig } from "@/lib/fretgone/inspection/config";
import {
  createLiveToken,
  LIVE_CAPTURE_INSTRUCTIONS,
} from "@/lib/fretgone/inspection/live";
import { HOUR_MS, INSPECTION_LIMITS } from "@/lib/fretgone/inspection/limits";
import { consumeRateLimit } from "@/lib/fretgone/inspection/store";
import { GUIDANCE_KEYS } from "@/lib/fretgone/inspection/guidance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { mode?: string } | null;
  const settlement = body?.mode === "settlement";
  const config = inspectionConfig(settlement ? "settlement" : "inspection");
  if (!config.available || !config.apiKey || !config.postgresUrl) {
    return Response.json(
      {
        error: "inspection_unavailable",
        message: config.unavailableReason ?? "Inspection is unavailable.",
      },
      { status: 503 }
    );
  }

  const ip = clientIp(request);
  const windowStart = new Date(Math.floor(Date.now() / HOUR_MS) * HOUR_MS);
  try {
    const limit = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: `live-token:${ip}`,
      windowStart,
      limit: INSPECTION_LIMITS.liveTokensPerHourPerIp,
    });
    if (!limit.allowed) {
      return Response.json(
        {
          error: "rate_limited",
          message: "Too many camera sessions. Try again later.",
        },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }
    const globalLimit = await consumeRateLimit({
      postgresUrl: config.postgresUrl,
      bucketKey: "live-token-global",
      windowStart: new Date(
        Math.floor(Date.now() / (24 * HOUR_MS)) * 24 * HOUR_MS
      ),
      limit: INSPECTION_LIMITS.liveTokensPerDayGlobal,
    });
    if (!globalLimit.allowed) {
      return Response.json(
        {
          error: "rate_limited",
          message: "Camera guidance is busy right now. Try again tomorrow.",
        },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }
  } catch (error) {
    console.error("[fretgone/inspection/live-token] rate-limit failure", error);
    return Response.json(
      {
        error: "inspection_unavailable",
        message: "Inspection is temporarily unavailable.",
      },
      { status: 503 }
    );
  }

  try {
    const live = await createLiveToken(config, { allowTools: !settlement });
    return Response.json({
      token: live.token,
      model: live.model,
      expiresAt: live.expiresAt,
      guidance: {
        allowed: GUIDANCE_KEYS,
        previewMaxEdge: INSPECTION_LIMITS.previewMaxEdge,
        frameIntervalMs: INSPECTION_LIMITS.liveFrameIntervalMs,
      },
      instructions: LIVE_CAPTURE_INSTRUCTIONS,
      tools: settlement ? [] : (await import("@/lib/fretgone/inspection/tools/registry"))
        .INSPECTION_TOOL_DECLARATIONS,
    });
  } catch (error) {
    console.error("[fretgone/inspection/live-token] failed", error);
    return Response.json(
      {
        error: "live_unavailable",
        message: "Live camera guidance is temporarily unavailable.",
      },
      { status: 502 }
    );
  }
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
