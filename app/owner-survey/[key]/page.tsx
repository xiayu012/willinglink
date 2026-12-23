import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadSurvey } from "@/lib/fretgone/owner-survey/view";
import { SurveyPage } from "./survey-page";

export const metadata: Metadata = { title: "A question for every owner", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 每个人自己的链接：业主在这里选，董事在这里发出、看结果（2026-12-23）。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const v = await loadSurvey(key).catch((e) => { console.error("Owner survey page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!v) notFound();
  return <SurveyPage k={key} v={v} />;
}
