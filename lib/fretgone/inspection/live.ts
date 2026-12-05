import "server-only";

import type { InspectionConfig } from "./config";
import { INSPECTION_LIMITS } from "./limits";

/**
 * Server-issued ephemeral Live token. The long-lived Gemini key never reaches
 * the browser; the token is single-use and short-lived.
 *
 * Live is constrained to short capture-quality cues. Gemini's Live API emits
 * audio with an output transcript; the browser reads only that transcript and
 * never plays the audio. It never concludes pass/fail or interprets standards.
 * The browser applies a second cue allowlist in `guidance.ts`.
 */

export const LIVE_CAPTURE_INSTRUCTIONS = [
  "You are helping a person aim a phone camera at a painted architectural surface.",
  "Look only at capture quality: distance, framing, focus, steadiness, lighting, and glare.",
  "Respond with one short English cue from this list and nothing else:",
  "closer; step back; hold still; too dark; glare; looks good.",
  "Never comment on workmanship, defects, standards, preparation, adhesion, quality, pass/fail, or who caused anything.",
  "Do not answer questions or add explanations.",
].join(" ");

export type LiveToken = {
  token: string;
  model: string;
  expiresAt: string;
};

type AuthTokenLike = {
  name?: string;
  token?: string;
};

type GenAiLike = {
  authTokens: {
    create: (request: unknown) => Promise<AuthTokenLike>;
  };
};

async function genAiClient(apiKey: string): Promise<GenAiLike> {
  const sdk = await import("@google/genai");
  return new sdk.GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  }) as unknown as GenAiLike;
}

export async function createLiveToken(
  config: InspectionConfig
): Promise<LiveToken> {
  if (!config.apiKey) {
    throw new Error("inspection is not configured");
  }
  const ai = await genAiClient(config.apiKey);
  const expireTime = new Date(
    Date.now() + INSPECTION_LIMITS.liveTokenMs
  ).toISOString();

  const created = await ai.authTokens.create({
    config: {
      uses: 1,
      expireTime,
      newSessionExpireTime: new Date(
        Date.now() + 60 * 1000
      ).toISOString(),
      liveConnectConstraints: {
        model: config.liveModel,
        config: {
          responseModalities: ["AUDIO"],
          outputAudioTranscription: {},
          systemInstruction: {
            parts: [{ text: LIVE_CAPTURE_INSTRUCTIONS }],
          },
        },
      },
      lockAdditionalFields: [
        "systemInstruction",
        "responseModalities",
        "outputAudioTranscription",
      ],
    },
  });

  // The SDK has returned the token under `name` in current versions. Keep a
  // narrow fallback so a rename cannot leak the API key or return `undefined`.
  const token =
    typeof created.name === "string"
      ? created.name
      : typeof created.token === "string"
        ? created.token
        : null;
  if (!token) {
    throw new Error("Live token response did not include a token");
  }

  return { token, model: config.liveModel, expiresAt: expireTime };
}
