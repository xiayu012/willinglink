// 数字和付费下载：
//   POST { visitor, pocket?, ids }                 还剩多少，这几张各要多少
//   POST { visitor, pocket?, id, shown, signed? }  下载这张，按钮上写着 shown 美分 → Reply
// pocket 是这台设备小钥匙的地址，signed 是它签好的付款单。没对他开始收钱时一律回 { off: true }。
// 规矩见 lib/stream/credit/README.md。
import { after, NextResponse } from "next/server";
import { isAddress } from "viem";
import { download, look } from "@/lib/stream/credit";
import { paying } from "@/lib/stream/credit/open";
import { lookOf, VISITOR } from "@/lib/stream/person";
import { signed } from "@/lib/stream/wallet";
import { feesStuck, tellOwner } from "@/lib/stream/wallet/alert";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export async function POST(request: Request) {
  const text = await request.text();
  let body: Record<string, unknown> | null = null;
  try {
    body = text.length > 20_000 ? null : JSON.parse(text);
  } catch {
    // 下面一起按格式不对处理
  }
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  if (!paying(visitor)) {
    return NextResponse.json({ off: true });
  }
  const pocket =
    typeof body?.pocket === "string" && isAddress(body.pocket)
      ? body.pocket
      : null;
  try {
    if (isId(body?.id)) {
      const shown = Number(body.shown);
      return NextResponse.json(
        await download(
          visitor,
          body.id,
          Number.isFinite(shown) ? shown : 0,
          pocket,
          signed(body.signed),
          (work) => after(work),
          lookOf(request, null).net
        )
      );
    }
    const ids = Array.isArray(body?.ids) ? body.ids.filter(isId) : [];
    return NextResponse.json(await look(visitor, ids.slice(0, 60), pocket));
  } catch (error) {
    console.error(
      "[stream/credit]",
      (error as { shortMessage?: string }).shortMessage ?? error
    );
    if (feesStuck(error)) {
      after(() => tellOwner(error));
      return NextResponse.json({ error: "paused" }, { status: 503 });
    }
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
