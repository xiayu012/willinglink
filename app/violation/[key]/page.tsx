import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadView } from "@/lib/fretgone/violation/view";
import { loadEvidence } from "@/lib/fretgone/violation/evidence";
import { CasePage } from "./case-page";
import { EvidencePage } from "./evidence-page";

export const metadata: Metadata = { title: "A community matter", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 违规案（2026-12-23）：同一个网址格式，董事、业主、邻居、听证委员各开各的一面。页面一律英文，不登录。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const book = await loadEvidence(key).catch(() => null);
  if (book) return <EvidencePage k={key} v={book} />;
  const view = await loadView(key).catch((e) => { console.error("Violation page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!view) notFound();
  return <CasePage k={key} v={view} />;
}
