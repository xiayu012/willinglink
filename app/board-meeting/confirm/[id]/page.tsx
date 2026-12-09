import type { Metadata } from "next";
import { ConfirmMeeting } from "./confirm-meeting";

export const metadata: Metadata = { title: "Confirm your board meeting | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ConfirmMeeting id={(await params).id} />;
}
