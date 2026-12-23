import { notFound } from "next/navigation";
import { isImportToken } from "@/lib/stream/produce/batch";
import { ImportDesk } from "./desk";

// 只给老板用：批量出图。链接里的口令在库里（stream.setting 的 import_token），不对就当没有这一页。
export const dynamic = "force-dynamic";
export const metadata = {
  title: "批量出图",
  robots: { index: false },
  referrer: "no-referrer" as const,
};

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!(await isImportToken(token))) {
    notFound();
  }
  return <ImportDesk token={token} />;
}
