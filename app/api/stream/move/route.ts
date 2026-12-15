// 搬家用：把还在数据库里的旧图一批批复制到文件托管，复制完逐张核对大小。只复制，不删数据库里的原图。
// 一次一小批，返回下一批从哪里开始；搬过的会跳过，中断了从头再来也没事。只有带对了 STREAM_ADMIN_TOKEN 才理。
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { hostedSize, hostImage } from "@/lib/stream/recipe/image-host";
import { storedBytes, storedImages } from "@/lib/stream/recipe/store";

export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const BATCH = 60;
const AT_ONCE = 10;

export async function POST(request: Request) {
  const want = Buffer.from(process.env.STREAM_ADMIN_TOKEN?.trim() ?? "");
  const got = Buffer.from(request.headers.get("x-admin-token") ?? "");
  if (
    want.length === 0 ||
    want.length !== got.length ||
    !timingSafeEqual(want, got)
  ) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    after?: unknown;
  } | null;
  const after =
    typeof body?.after === "string" && UUID.test(body.after)
      ? body.after
      : "00000000-0000-0000-0000-000000000000";
  const rows = await storedImages(after, BATCH);
  let copied = 0;
  const bad: string[] = [];
  const one = async ({ id, size }: (typeof rows)[number]) => {
    try {
      if ((await hostedSize(id)) === size) {
        return;
      }
      const image = await storedBytes(id);
      if (image) {
        await hostImage(id, image.bytes, image.mime);
        copied += 1;
      }
      if ((await hostedSize(id)) !== size) {
        bad.push(id);
      }
    } catch (error) {
      console.error("[stream/move]", id, error);
      bad.push(id);
    }
  };
  for (let i = 0; i < rows.length; i += AT_ONCE) {
    await Promise.all(rows.slice(i, i + AT_ONCE).map(one));
  }
  return NextResponse.json({
    seen: rows.length,
    copied,
    bad,
    next: rows.length === BATCH ? rows.at(-1)?.id : null,
  });
}
