import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import type { InspectionEvidence, SignedInspectionEvidence } from "./types";

function sign(evidence: InspectionEvidence, secret: string): string {
  return createHmac("sha256", secret)
    .update(JSON.stringify(evidence))
    .digest("base64url");
}

export function signEvidence(
  evidence: InspectionEvidence,
  secret: string
): SignedInspectionEvidence {
  return { evidence, signature: sign(evidence, secret) };
}

export function verifyEvidenceReceipt(
  value: unknown,
  secret: string
): value is SignedInspectionEvidence {
  if (!value || typeof value !== "object") return false;
  const receipt = value as Partial<SignedInspectionEvidence>;
  if (!receipt.evidence || typeof receipt.signature !== "string") return false;
  const expected = Buffer.from(sign(receipt.evidence, secret));
  const actual = Buffer.from(receipt.signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
