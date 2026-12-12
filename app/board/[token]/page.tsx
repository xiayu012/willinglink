import type { Metadata } from "next";
import Home from "../../page";
import { loadBoardForm } from "@/lib/fretgone/emergency/board";
import { BoardForm } from "./board-form";

export const metadata: Metadata = { title: "Emergency repairs | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 董事点邮件里的按钮到这里（2026-12-12 jimmy）：首页上盖一层表单，网址独立；关掉就能接着逛首页。
export default async function BoardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const form = await loadBoardForm(token).catch(() => null);
  return (
    <>
      <Home />
      <BoardForm token={token} form={form} />
    </>
  );
}
