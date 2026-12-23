import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadAssessment } from "@/lib/fretgone/assessment/view";
import { AssessmentPage } from "./assessment-page";

export const metadata: Metadata = { title: "Special assessment", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 特别摊派（2026-12-23）：同一个网址格式，董事和业主各开各的一面。页面一律英文，不登录。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const view = await loadAssessment(key).catch((e) => { console.error("Special assessment page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!view) notFound();
  return <AssessmentPage k={key} v={view} />;
}
