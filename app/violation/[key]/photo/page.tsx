import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { personOf, withDb } from "@/lib/fretgone/violation/store";
import { CaseCamera } from "./case-camera";

export const metadata: Metadata = { title: "Take a photo", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 邮件里的链接点开直接是取景框（2026-12-23 jimmy：“点了链接就可以拍照……不要把别人先扯进我们的网页”）。
// 案子、身份、要拍什么都在链接里，不问任何问题。
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const who = await withDb((sql) => personOf(sql, key)).catch(() => null);
  if (!who) notFound();
  const { me, c } = who;
  const what = me.role === "owner" ? "Show that it is fixed" : me.role === "neighbor" || me.role === "witness" ? "Show what you saw" : "Show how it looks now";
  return <CaseCamera k={key} title={what} about={c.data.observed} place={me.role === "witness" ? "" : c.data.unit} asker={c.data.name} role={me.role} harass={c.data.evidenceFor === "harassment"} closed={c.stage === "closed"} />;
}
