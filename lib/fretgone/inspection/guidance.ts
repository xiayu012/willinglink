/**
 * Live-capture guidance smoothing.
 *
 * The Live model may return free text. The browser never displays it directly:
 * it is mapped to a small fixed allowlist, and must be stable for HOLD_MS
 * before it replaces the current cue. This prevents flicker and prevents the
 * Live model from ever showing a workmanship conclusion.
 */

export const GUIDANCE_KEYS = [
  "closer",
  "step_back",
  "hold_still",
  "too_dark",
  "glare",
  "looks_good",
  "show_vin_label",
] as const;

export type GuidanceKey = (typeof GUIDANCE_KEYS)[number];

export const GUIDANCE_LABELS: Record<GuidanceKey, string> = {
  closer: "Move closer",
  step_back: "Step back a little",
  hold_still: "Hold still",
  too_dark: "Too dark — add light",
  glare: "Glare — change angle",
  looks_good: "Looks good — take the photo",
  show_vin_label: "Show the VIN label",
};

export const HOLD_MS = 1200;

export function isNearlyBlackFrame(pixels: Uint8ClampedArray): boolean {
  if (pixels.length < 4) return false;
  for (let i = 0; i < pixels.length; i += 64) {
    if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 16) return false;
  }
  return true;
}
export const COOLDOWN_MS = 2200;

const PATTERNS: ReadonlyArray<[GuidanceKey, RegExp]> = [
  ["looks_good", /\b(looks? good|good|clear enough|ready|perfect)\b/i],
  ["step_back", /\b(step back|too close|back up|move away|farther|further)\b/i],
  ["closer", /\b(closer|move in|too far|get near)\b/i],
  ["hold_still", /\b(hold still|steady|blurry|blurred|out of focus|focus)\b/i],
  ["too_dark", /\b(too dark|dark|dim|low light|add light|brighter)\b/i],
  ["glare", /\b(glare|glaring|reflection|reflective|shine|hot spot)\b/i],
  [
    "show_vin_label",
    /\b(show|find|bring|frame)\s+(?:the\s+)?(?:vehicle\s+)?vin(?:\s+number)?\s+label\b|\bv(?:e|i)n label\b/i,
  ],
];

/** Map arbitrary model text to a safe fixed cue, or null to ignore it. */
export function normalizeGuidance(text: string): GuidanceKey | null {
  const clean = text.trim();
  if (!clean) return null;
  // Reject anything that looks like a workmanship conclusion outright.
  if (
    /\b(pass|fail|defect|defective|violation|noncompliant|non-compliant|code|adhesion|peel|prep|level\s*[0-9])\b/i.test(
      clean
    )
  ) {
    return null;
  }
  for (const [key, pattern] of PATTERNS) {
    if (pattern.test(clean)) return key;
  }
  return null;
}

/** Extract the Live model's text transcript without exposing generated audio. */
export function extractLiveText(message: unknown): string {
  if (!message || typeof message !== "object") return "";
  const record = message as {
    text?: unknown;
    serverContent?: {
      outputTranscription?: { text?: unknown };
      modelTurn?: { parts?: { text?: unknown }[] };
    };
  };
  const transcript = record.serverContent?.outputTranscription?.text;
  if (typeof transcript === "string") return transcript;
  if (typeof record.text === "string") return record.text;
  const parts = record.serverContent?.modelTurn?.parts;
  if (Array.isArray(parts)) {
    return parts
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

export type GuidanceState = {
  candidate: GuidanceKey | null;
  candidateSince: number;
  shown: GuidanceKey | null;
  shownAt: number;
};

export function initialGuidanceState(now = 0): GuidanceState {
  return { candidate: null, candidateSince: now, shown: null, shownAt: 0 };
}

export type GuidanceStep = {
  state: GuidanceState;
  /** Cue to display, or null to leave the current display unchanged. */
  cue: GuidanceKey | null;
  /** True when this call changed what is displayed. */
  changed: boolean;
};

/**
 * Hysteresis + cooldown:
 * - a new candidate must remain the same for HOLD_MS before it is shown;
 * - once shown, a different cue cannot replace it until COOLDOWN_MS passes.
 */
export function smoothGuidance(
  state: GuidanceState,
  incoming: string,
  now: number
): GuidanceStep {
  const key = normalizeGuidance(incoming);
  if (key === null) {
    if (state.candidate === null) return { state, cue: null, changed: false };
    return {
      state: { ...state, candidate: null, candidateSince: now },
      cue: null,
      changed: false,
    };
  }

  if (key === state.candidate) {
    const stableFor = now - state.candidateSince;
    const cooledDown = now - state.shownAt >= COOLDOWN_MS;
    if (
      stableFor >= HOLD_MS &&
      (state.shown === null || (key !== state.shown && cooledDown))
    ) {
      return {
        state: { ...state, shown: key, shownAt: now },
        cue: key,
        changed: key !== state.shown,
      };
    }
    return { state, cue: null, changed: false };
  }

  return {
    state: { ...state, candidate: key, candidateSince: now },
    cue: null,
    changed: false,
  };
}
