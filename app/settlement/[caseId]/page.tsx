import type { Metadata } from "next";
import { ClaimCase } from "../claim-case";

export const metadata: Metadata = {
  title: "Your property damage claim | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SettlementCasePage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;
  return <ClaimCase caseId={caseId} />;
}
