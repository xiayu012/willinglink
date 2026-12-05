/**
 * Finite server-side limits for the unauthenticated inspection endpoints.
 * Every value is deliberately small; there is no unbounded path.
 */
export const INSPECTION_LIMITS = {
  /**
   * Decoded still-image bytes. Kept below Vercel's per-request body ceiling
   * once base64 expansion is counted; a 1920×1080 camera JPEG is far smaller.
   */
  maxImageBytes: 3 * 1024 * 1024,
  minDimension: 320,
  maxDimension: 8192,
  /** Live ephemeral token lifetime. */
  liveTokenMs: 10 * 60 * 1000,
  /** Maximum number of preview frames a browser may send in one session. */
  maxLiveFrames: 400,
  /** Minimum gap between preview frames (also enforced in the browser). */
  liveFrameIntervalMs: 1500,
  /** Longest side of the throttled preview sent to the Live model. */
  previewMaxEdge: 384,
  /** Per-IP API budgets. */
  liveTokensPerHourPerIp: 12,
  liveTokensPerDayGlobal: 60,
  assessmentsPerHourPerIp: 8,
  /** Global daily ceilings; last-resort caps on unauthenticated spend. */
  assessmentsPerDayGlobal: 50,
  /** Request body ceiling (JSON + base64), below Vercel's function limit. */
  maxRequestBodyBytes: 4 * 1024 * 1024 + 200 * 1024,
} as const;

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
