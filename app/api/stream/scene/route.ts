// 场记板的接口：
//   POST { visitor, id, source, words, pocket?, signed? }  说一句话，排一张图（id 由浏览器起，刷新页面也认得回来）
//   POST { visitor, open: id }           点开右上角画好的那张，从此算给他看过
//   POST { visitor, publish: id, on }    发布到公共池（on: false 是收回来）
//   GET  ?visitor=&ids=a,b               那几张画到哪了
import { after, NextResponse } from "next/server";
import { isAddress } from "viem";
import {
  makeScene,
  publishScene,
  sceneStates,
} from "@/lib/stream/produce/scene";
import { dispatch } from "@/lib/stream/queue";
import { hostedUrl } from "@/lib/stream/recipe/image-host";
import { markServed } from "@/lib/stream/recipe/store";
import { signed } from "@/lib/stream/wallet";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const uuid = (v: unknown) => (typeof v === "string" && UUID.test(v) ? v : null);

export async function POST(request: Request) {
  const text = await request.text();
  let body: Record<string, unknown> | null = null;
  try {
    body = text.length > 8000 ? null : JSON.parse(text);
  } catch {
    // 下面一起按格式不对处理
  }
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const open = uuid(body?.open);
    if (open) {
      const [mine] = await sceneStates(visitor, [open]);
      if (mine?.state !== "ready") {
        return NextResponse.json({ error: "not ready" }, { status: 404 });
      }
      await markServed(visitor, [{ artifactId: open, arm: "mine" }]);
      return NextResponse.json({ ok: true });
    }
    const publish = uuid(body?.publish);
    if (publish) {
      const reply = await publishScene(visitor, publish, body?.on !== false);
      return reply
        ? NextResponse.json(reply)
        : NextResponse.json({ error: "not ready" }, { status: 404 });
    }
    const id = uuid(body?.id);
    const words =
      typeof body?.words === "string" ? body.words.trim().slice(0, 600) : "";
    if (!id || !words) {
      return NextResponse.json({ error: "bad input" }, { status: 400 });
    }
    const pocket =
      typeof body?.pocket === "string" && isAddress(body.pocket)
        ? body.pocket
        : null;
    const proof = signed(body?.signed);
    const reply = await makeScene({
      id,
      visitor,
      source: uuid(body?.source),
      words,
      pocket,
      proof: pocket && proof ? { pocket, signed: proof } : null,
    });
    if (reply.state === "drawing") {
      after(() =>
        dispatch().catch((error) => console.error("[stream/dispatch]", error))
      );
    }
    return NextResponse.json(reply);
  } catch (error) {
    // 不把他的原话写进日志。
    console.error(
      "[stream/scene]",
      error instanceof Error ? error.name : "",
      (error as { status?: number })?.status ?? ""
    );
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const visitor = q.get("visitor") ?? "";
  const ids = (q.get("ids") ?? "").split(",").filter((i) => UUID.test(i));
  if (!VISITOR.test(visitor) || ids.length === 0 || ids.length > 20) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const scenes = await sceneStates(visitor, ids);
    // 画好的直接给文件托管的地址，打开时不用再绕我们的服务器。
    return NextResponse.json({
      scenes: scenes.map((s) =>
        s.state === "ready" ? { ...s, src: hostedUrl(s.id) } : s
      ),
    });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
