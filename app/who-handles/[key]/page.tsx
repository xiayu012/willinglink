import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadWho } from "@/lib/fretgone/who-handles/view";
import { WhoPage } from "./who-page";

export const metadata: Metadata = { title: "Who handles what", description: "Your answers on a shared list.", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 每个人自己的链接（2026-12-23）。来的多半是小区以外的人，页面上不提我们的牌子。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const v = await loadWho(key).catch((e) => { console.error("Who handles page failed:", e instanceof Error ? e.message : "error"); return null; });
  if (!v) notFound();
  return <WhoPage k={key} v={v} />;
}
