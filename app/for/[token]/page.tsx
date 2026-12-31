import type { Metadata } from "next";
import { Handed } from "./handed";

// 朋友发来的链接：替他写好的信（lib/fretgone/handoff.ts）。不进搜索引擎。
export const metadata: Metadata = { title: "Your letter is written · FretGone", description: "Someone who knows you got your letter ready. It only needs your OK.", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <Handed token={(await params).token} />;
}
