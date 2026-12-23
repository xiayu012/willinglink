import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadConsent } from "@/lib/fretgone/board-consent/view";
import { ConsentPage } from "./consent-page";

export const metadata: Metadata = { title: "A board decision", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 每位董事自己的签名页；同一页到时变成会议和投票页（2026-12-23）。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const v = await loadConsent(key).catch((e) => { console.error("Board consent page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!v) notFound();
  return <ConsentPage k={key} v={v} />;
}
