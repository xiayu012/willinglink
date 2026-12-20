import { after } from "next/server";
import {
  adaptersEnabled,
  handleInboundMessage,
  jsonWithCors,
  toErrorResponse,
} from "@/lib/chat/adapter";
import { markCommunication, hasNewInboundSince } from "@/lib/chat/coliving/repo";
import { runShadowTurn, shadowEnabled } from "@/lib/chat/coliving/shadow";
import { runColivingTurn } from "@/lib/chat/coliving/turn";
import { emptyTwiml, sendSms, verifyTwilioSignature } from "@/lib/chat/twilio";
import { isColivingPhone, smsAi } from "@/lib/fretgone/sms-ai";
import { handleEmergencySms } from "@/lib/fretgone/emergency/sms";
import { logIntake } from "@/lib/fretgone/intake";

// 与 /api/xhs/messages 同理：AI 那段跑在 after() 里，仍算在这个预算内。
//
// 60 秒撞过墙，**120 秒也撞过**：2026-09-02 加了批判器之后，一轮要跑
// 生成 2–3 次 + 每条出站各审一次 + 可能的重写，其中一次外部调用卡了
// 117.81 秒，整轮被杀，住户收不到任何回复。
//
// **这里是唯一的时间上限，模型调用本身不设时限**（MVP 阶段不做那层复杂度）。
// 实测最重的一轮约 93 秒。要是再撞墙，先看是不是又给一轮加了新的模型调用。
export const maxDuration = 300;
export const preferredRegion = "sfo1";

/**
 * Twilio 短信 —— **本项目唯一的 Twilio 入口**。
 *
 * 曾经短暂存在过 `/api/twilio/coliving`，已合并到这里，不要再开第二条。
 *
 * 两种大脑，由 `TWILIO_BRAIN` 选择：
 *
 * - `coliving`（默认）合租房管理。走 `lib/ai/brains` 的 coliving 大脑，
 *   事实落在 `coliving` schema 的世界模型里（人、房子、成员关系、事件、
 *   Case、Decision、Communication）。**陌生的合法号码不再被模板拒绝**：先给他
 *   建好上下文（role other / resides unknown），第一条发固定的自我介绍，第二条
 *   正常回复（2026-10-01 老板口径）。只有连号码都解析不出来才回那一句兜底文案。
 * - `rental` 租房搜索。走 `handleInboundMessage` → Chat Engine，
 *   跨渠道共用同一条 conversation，**需要 channel-identity 表**。
 *
 * 为什么不同步回 TwiML 正文：Twilio 对 webhook 只等约 15 秒，而一轮带
 * 1–2 万字符准则、可能还要调工具的对话会压线。所以**立刻回空 TwiML，
 * 回复走出站 API**——跟小红书那条踩过的是同一个坑。
 */
export async function POST(request: Request) {
  if (!adaptersEnabled()) {
    return new Response(
      "channel adapters disabled (set CHANNEL_ADAPTERS_ENABLED=1)",
      { status: 503 }
    );
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return new Response("expected form-encoded body", { status: 400 });
  }

  const params: Record<string, string> = {};
  for (const [k, v] of form.entries()) {
    params[k] = typeof v === "string" ? v : "";
  }

  const verified = verifyTwilioSignature({
    request,
    params,
    signature: request.headers.get("x-twilio-signature"),
  });
  // 2026-12-10 实测：Twilio 现在打到 willinglink.com，而 TWILIO_WEBHOOK_URL 写的是 www，按它验必然失败。
  // 合租房这条照旧（不改它的行为，等老板决定）；用实际地址验过的，只让 FretGone 紧急维修的短信回复通过。
  let emergencyOnly = false;
  if (!verified.ok) {
    const viaRequestUrl = verifyTwilioSignature({ request, params, signature: request.headers.get("x-twilio-signature"), useRequestUrl: true });
    if (!viaRequestUrl.ok) {
      console.log("[twilio] 验签失败：", verified.reason);
      return new Response("signature verification failed", { status: 403 });
    }
    emergencyOnly = true;
  }

  const from = (params.From ?? "").trim();
  const body = (params.Body ?? "").trim();
  const messageSid = (params.MessageSid ?? "").trim();

  // 彩信里的照片和文件（FretGone 渠道；合租房的处理不变）。只有图没有字的，以前整条丢掉。
  const media = Array.from({ length: Math.min(Number(params.NumMedia) || 0, 4) }, (_, i) => ({ url: params[`MediaUrl${i}`] ?? "", type: params[`MediaContentType${i}`] ?? "" })).filter((m) => m.url.startsWith("https://api.twilio.com/"));
  if (from && !body && media.length && !(await isColivingPhone(from)) && (process.env.TWILIO_BRAIN ?? "coliving").trim() === "coliving") {
    after(() => smsAi(from, "", null, media));
    return emptyTwiml();
  }

  // 送达回执等非消息回调也会打到这里，静默收下
  if (!(from && body)) {
    return emptyTwiml();
  }

  // 总收件口：每条进来的短信都留一份（2026-12-12）。
  after(() => logIntake({ channel: "sms", sender: from, text: body, sourceRef: messageSid || null }));

  // FretGone 紧急维修：供应商 / 董事回我们发的派工短信（YES / NO）。只认领 24 小时内收过
  // 未结紧急维修短信的号码；其它短信照旧交给下面的合租房 / 租房大脑。
  const coliving = await isColivingPhone(from);
  const emergencyReply = await handleEmergencySms(from, body).catch((e: Error) => {
    console.error("[twilio] emergency sms failed:", e.message);
    return null;
  });
  // 合租房以外的号码：固定代码做它的动作，渠道上的 AI 另外看这条话和往来。
  const fretgone = !coliving && (process.env.TWILIO_BRAIN ?? "coliving").trim() === "coliving";
  if (fretgone) after(() => smsAi(from, body, emergencyReply, media));
  if (!emergencyReply && fretgone) return emptyTwiml();
  if (!emergencyReply && emergencyOnly) {
    console.log("[twilio] 验签失败（按 TWILIO_WEBHOOK_URL），且不是紧急维修短信回复");
    return new Response("signature verification failed", { status: 403 });
  }
  if (emergencyReply) {
    const esc = emergencyReply.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response><Message>${esc}</Message></Response>`, {
      status: 200,
      headers: { "Content-Type": "text/xml; charset=utf-8" },
    });
  }

  const brain = (process.env.TWILIO_BRAIN ?? "coliving").trim();

  if (brain === "rental") {
    // 老路径：DB 支撑的跨渠道会话。同步返回，因为它没有出站投递通道。
    try {
      const result = await handleInboundMessage({
        channel: "sms",
        externalUserId: from,
        text: body,
        externalMessageId: messageSid || null,
      });
      return jsonWithCors({ ok: true, chatId: result.chatId, reply: result.text });
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  // **必须在生产版本开跑之前取这个时刻**：影子跑用它给快照截断，
  // 冻的是"这条消息进来之前"的世界。取晚了会把生产版本这一轮自己写的
  // decision/message 混进快照，候选版本等于看着答案答题。
  const arrivedAt = new Date();

  after(async () => {
    try {
      /**
       * communication 先落库成 queued，发完再回写——发送结果本身也是事实账本的一部分。
       *
       * **返回 `sent` 本身**（`ok` 真不真）：投递结果得让调用方拿得到。首次介绍那条
       * 尤其要紧——`ok: false` 却当成发出去，住户会永远收不到那句介绍，账上却写着
       * 已经介绍过了（见下面 `onIntroduction` 的回话）。
       */
      const deliver = async (
        to: string,
        text: string,
        communicationId: string | null
      ) => {
        const sent = await sendSms(to, text);
        if (communicationId) {
          await markCommunication({
            communicationId,
            status: sent.ok ? "sent" : "failed",
            externalMessageId: sent.ok ? sent.sids.join(",") || null : null,
            error: sent.ok ? null : (sent.error ?? "unknown"),
          });
        }
        if (!sent.ok) {
          console.log("[twilio] 发送失败：", sent.error);
        }
        return sent;
      };

      const outcome = await runColivingTurn({
        channel: "sms",
        from,
        text: body,
        /**
         * **第一条（首次接触那条固定自我介绍）在这里就发出去了——早于模型。**
         *
         * `runColivingTurn` 一准备好这条 communication（那时主生成还没开始）就
         * `await` 这个回调，所以对住户来说顺序是**确定**的：先自我介绍，后正常回复。
         * 以前把两条都塞进下面那个 `Promise.all` 并发发，谁先到是网络运气，可能
         * 回复先到、自我介绍后到——那种顺序读起来像是两个人。
         *
         * 这里只投递、只记账，**不掺任何文案**：正文逐字来自单点文案
         * `coordinator-self-description.md`。
         *
         * **必须如实回话**：`sendSms` 返回 `ok: false` 时这条介绍就没送到，
         * 本轮不能把它当已发出（`turn.ts` 会据此撤销它、记 failed、下一轮重试），
         * 更不能在上下文里告诉模型"你已经介绍过了"。
         */
        onIntroduction: async (intro) => {
          const sent = await deliver(from, intro.body, intro.communicationId);
          return { delivered: sent.ok, error: sent.ok ? null : (sent.error ?? "unknown") };
        },
      });

      // 给本人的回复 + 主动发给房子里其他人的（杠杆二），互不依赖，并发发出去。
      // 以前是 for 循环挨个 await，三个人就是三倍的短信网络延迟串在一起；
      // Twilio 的 sendSms 调用之间没有先后关系，改并发是纯 I/O 层面的提速，
      // 不影响任何一条短信的内容或落库顺序（markCommunication 各写各的行）。
      //
      // **注意上面那条自我介绍不在这里**：它在上面已经单独、顺序地发完了。
      // 唯一还进这个并发组的是"回给本人"的第二条（`outcome.reply`）与发给别人的。
      await Promise.all([
        outcome.reply
          ? deliver(from, outcome.reply, outcome.replyCommunicationId)
          : Promise.resolve(),
        ...outcome.outbound.map((msg) => {
          // 竞态门禁：如果目标人在本轮开始后发来了新消息，上下文已过期，
          // 跳过此条出站消息而非发出。避免在对方已表态后再发一遍"你愿意吗"。
          async function deliverWithGate() {
            if (msg.personId && outcome.turnStartedAt) {
              const hasNew = await hasNewInboundSince(msg.personId, "sms", outcome.turnStartedAt);
              if (hasNew) {
                if (msg.communicationId) {
                  await markCommunication({
                    communicationId: msg.communicationId,
                    status: "skipped",
                    externalMessageId: null,
                    error: "上下文过期：目标人在本轮开始后有新入站，此条征询已作废",
                  });
                }
                console.log("[twilio] 跳过过期出站消息，目标已有新入站，communicationId：", msg.communicationId ?? msg.personId);
                return;
              }
            }
            return deliver(msg.to, msg.text, msg.communicationId);
          }
          return deliverWithGate();
        }),
      ]);

      console.log(
        "[twilio]",
        JSON.stringify({
          messageSid,
          unknownSender: outcome.unknownSender,
          // 首次接触那一轮是 1（第一条固定介绍已单独发完），其余轮是 0
          introduction: outcome.introduction ? 1 : 0,
          decisionId: outcome.decisionId,
          modules: outcome.modules,
          tools: outcome.toolsUsed,
          promptChars: outcome.promptChars,
          replyChars: outcome.reply.length,
          outbound: outcome.outbound.length,
          // 成本可见：steps 是模型往返次数，带工具时一轮不止一次
          usage: outcome.usage,
        })
      );

      /**
       * **影子跑排在最后：短信已经发完了，这之后无论出什么事都不影响住户。**
       *
       * 它会把这栋房子在这条消息进来之前的完整世界状态冻成快照、恢复成
       * 一栋测试屋副本、让候选版本在副本上把这条消息重跑一遍，结果只落
       * `coliving.shadow_run`，**一条短信都不发**（见 shadow.ts 的四条
       * 安全性质）。这样真实流量会自动沉淀成可重放的语料。
       *
       * 默认关闭（`COLIVING_SHADOW=1` 才开）：它让一轮总耗时大致翻倍，
       * 而这条路由的 `maxDuration` 是有限的。
       */
      if (shadowEnabled()) {
        await runShadowTurn({
          channel: "sms",
          from,
          text: body,
          arrivedAt,
          productionReply: outcome.reply,
          productionTools: outcome.toolsUsed,
        }).catch((error) => {
          // shadow.ts 内部已经全程兜住异常，这里是第二层保险——
          // 影子永远不该让这条路由报错
          console.log(
            "[twilio] 影子跑异常（已忽略）：",
            error instanceof Error ? error.message : String(error)
          );
        });
      }
    } catch (error) {
      const name = error instanceof Error ? error.name : "UnknownError";
      const message = error instanceof Error ? error.message : String(error);
      // AI SDK 的错误对象别直接丢 console.error（见 AGENT_LOG 的 fail-open 事故）
      console.log("[twilio] failed", `${name}: ${message}`);
    }
  });

  return emptyTwiml();
}
