import type { Metadata } from "next";
import { ConfirmRequest } from "./confirm-request";

export const metadata: Metadata = {
  title: "Confirm your request | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  return <ConfirmRequest id={(await params).id} />;
}
