import { timingSafeEqual } from "node:crypto";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { liveEmail } from "@/workers/gmail/feature-pipeline.mjs";
import { setFeature } from "@/workers/gmail/self-serve.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// auto-feature 工作流（.github/workflows/auto-feature.yml）的回调：报告需求单走到哪一步了。
// stage: pr_open（代码写好、检查通过、开了 PR）/ live（已合并上线：只对这个小区打开开关，请提要求的人验收）/ failed（转人工）。
// 用共享密钥 FEATURE_PIPELINE_SECRET 认人。
// TODO(auto-dev) 需要在 Vercel 和 GitHub 仓库的 Secrets 里都设同一个 FEATURE_PIPELINE_SECRET；没设时这个接口一律拒绝。

type Body = { id?: number; stage?: string; feature?: string; pr_url?: string; note?: string; ids?: string };

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(request: Request) {
  const secret = process.env.FEATURE_PIPELINE_SECRET?.trim();
  const given = request.headers.get("x-pipeline-secret") || "";
  if (!secret || !same(given, secret)) return new Response("unauthorized", { status: 401 });
  const body = (await request.json().catch(() => ({}))) as Body;
  const id = Number(body.id);
  if (!Number.isInteger(id) || !["pr_open", "live", "failed"].includes(String(body.stage))) return new Response("bad request", { status: 400 });
  const sql = sqlClient();
  try {
    const [r] = await sql`select id, community, requester, understanding, feature, status from fretgone.feature_request where id = ${id}`;
    if (!r) return new Response("not found", { status: 404 });
    const feature = String(body.feature || r.feature || "");
    if (!/^fr_[a-z0-9_]{1,60}$/.test(feature)) return new Response("bad feature", { status: 400 });
    await sql`update fretgone.feature_request set status = ${body.stage!}, feature = ${feature}, updated_at = now() where id = ${id}`;
    // 埋点：pr_open / live / build_failed（自动开发没通过）。
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('feature_request', ${body.stage === "failed" ? "build_failed" : body.stage!}, ${String(id)}, ${body.pr_url || null})`.catch(() => {});
    // 网页聊天里提的：没有小区开关和邮件，记下做出了哪个功能，聊天里的 AI 会告诉他。
    if (r.community === "web") {
      const ids = String(body.ids ?? "").replace(/[^a-z0-9,-]/g, "").slice(0, 200);
      if (body.stage === "live" && ids) await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('feature_request', 'built_ids', ${String(id)}, ${ids})`.catch(() => {});
    } else if (body.stage === "live") {
      // 只对提要求的这个小区打开；别的小区默认关。推广由我们自己判断，不等人点头。
      await setFeature(sql, r.community, feature, true, "auto-feature");
      const mail = liveEmail(id, r.understanding || "");
      await sendGmailMessage({ to: [r.requester], subject: mail.subject, text: mail.body }).catch((e: Error) => console.error("[feature-request] live email failed", id, e.message));
    }
    // TODO(auto-dev) failed：通知运维（我们自己），附 PR 链接和失败原因。
    return Response.json({ ok: true });
  } finally {
    await sql.end();
  }
}
