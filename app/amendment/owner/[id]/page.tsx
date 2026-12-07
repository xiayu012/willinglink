import type { Metadata } from "next";
import { OwnerStatus } from "./owner-status";

export const metadata: Metadata = {
  title: "Your amendment request | FretGone",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OwnerPage({ params }: { params: Promise<{ id: string }> }) {
  return <OwnerStatus id={(await params).id} />;
}
