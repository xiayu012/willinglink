import type { Metadata } from "next";
import Home from "../../../page";
import { planExists } from "@/lib/fretgone/emergency/board";
import { BoardForm } from "../../[token]/board-form";

export const metadata: Metadata = { title: "Emergency repairs | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 业主发给董事会的信里直接带的链接（2026-12-12 jimmy）。业主也看得到这个链接，所以表单空白、提交后要本人邮件确认。
export default async function SharedBoardPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const plan = await planExists(ref).catch(() => null);
  return (
    <>
      <Home />
      <BoardForm planRef={ref} form={plan ? { community: plan.community, address: "", companies: [], owners: 0 } : null} />
    </>
  );
}
