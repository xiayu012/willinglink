import "server-only";

import type { InspectionConfig } from "./config";
import { INSPECTION_LIMITS } from "./limits";
import { INSPECTION_TOOL_DECLARATIONS } from "./tools/registry";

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
  "You are helping a person aim a phone camera at an item relevant to an HOA question.",
  "Look only at capture quality: distance, framing, focus, steadiness, lighting, and glare.",
  "Respond with one short English cue from this list and nothing else:",
  "closer; step back; hold still; too dark; glare; looks good; show the VIN label.",
  "Never comment on workmanship, defects, standards, preparation, adhesion, quality, pass/fail, or who caused anything.",
  "Do not answer questions or add explanations. If the user supplied a rule/question and objective facts are needed, request only registered tools. If a VIN is not legible, ask for a closer view of the VIN label; never guess it.",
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
  config: InspectionConfig,
  options: { allowTools?: boolean } = {}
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
      newSessionExpireTime: new Date(Date.now() + 60 * 1000).toISOString(),
      liveConnectConstraints: {
        model: config.liveModel,
        config: {
          responseModalities: ["AUDIO"],
          outputAudioTranscription: {},
          tools: options.allowTools === false ? [] : [{ functionDeclarations: INSPECTION_TOOL_DECLARATIONS }],
          systemInstruction: {
            parts: [{ text: LIVE_CAPTURE_INSTRUCTIONS }],
          },
        },
      },
      lockAdditionalFields: [
        "systemInstruction",
        "responseModalities",
        "outputAudioTranscription",
        "tools",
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
