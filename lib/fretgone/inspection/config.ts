import "server-only";

import { DEFAULT_DECISIONS_MODEL } from "./prompt";

/**
 * Server-only visual-inspection configuration.
 *
 * The operator has explicitly chosen Google's free tier, where submitted
 * content may be used to improve Google products. Photos are disclosed in the
 * feature UI and privacy policy. The server-side API key is still required.
 */
export type InspectionConfig = {
  available: boolean;
  apiKey: string | null;
  postgresUrl: string | null;
  liveModel: string;
  decisionsModel: string;
  unavailableReason: string | null;
};

export function inspectionConfig(mode: "inspection" | "settlement" = "inspection"): InspectionConfig {
  const apiKey = (mode === "settlement"
    ? process.env.FRETGONE_SETTLEMENT_GEMINI_API_KEY
    : process.env.GEMINI_API_KEY)?.trim() || null;
  const postgresUrl = process.env.POSTGRES_URL?.trim() || null;
  const liveModel =
    mode === "settlement" ? "gemini-3.8-live" : process.env.GEMINI_LIVE_MODEL?.trim() || "gemini-3.8-live";
  const decisionsModel =
    process.env.GEMINI_DECISIONS_MODEL?.trim() || DEFAULT_DECISIONS_MODEL;

  let unavailableReason: string | null = null;
  if (!apiKey) {
    unavailableReason = "Inspection is not configured on this deployment.";
  } else if (!postgresUrl) {
    unavailableReason =
      "Inspection is temporarily unavailable because report storage is not configured.";
  }

  return {
    available: unavailableReason === null,
    apiKey,
    postgresUrl,
    liveModel,
    decisionsModel,
    unavailableReason,
  };
}
