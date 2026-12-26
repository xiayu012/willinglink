import { ZhPage } from "../../zh-page";
import type { Metadata } from "next";
import { inspectionConfig } from "@/lib/fretgone/inspection/config";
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
  const { available, unavailableReason } = inspectionConfig("settlement");
  return (
    <>
      <ZhPage />
      <ClaimCase
        caseId={caseId}
        cameraAvailable={available}
        cameraUnavailableReason={unavailableReason}
      />
    </>
  );
}
