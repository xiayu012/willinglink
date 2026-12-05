/** Evidence returned by an allowlisted external-data tool. */
export type InspectionEvidence = {
  id: string;
  kind: "nhtsa_vin" | "google_search";
  title: string;
  summary: string;
  facts: Record<string, string>;
  sources: Array<{ title: string; url: string; publisher?: string }>;
  queriedAt: string;
  limitations: string[];
};

export type SignedInspectionEvidence = {
  evidence: InspectionEvidence;
  signature: string;
};
