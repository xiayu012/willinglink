import "server-only";

// 场记板的语音转文字（老板 2026-12-21：要跟 ChatGPT 同款）。
// ChatGPT 的做法是说完再转：录一段，发给 OpenAI 的转写模型，变成字放进输入框，人还能改。
// 这里用 OpenAI 的 gpt-transcribe，走 Vercel AI Gateway，每分钟 $0.0045。
import { db } from "../person";

const MODEL = process.env.STREAM_VOICE_MODEL?.trim() || "openai/gpt-transcribe";
/** 一天最多转多少秒：每个人 20 分钟，同一个网络 1 小时，全站 10 小时（约 $2.7） */
const MINE = 20 * 60;
const NET = 60 * 60;
const ALL = 10 * 60 * 60;

export type Heard = { state: "ok"; text: string } | { state: "full" };

export async function hear(
  who: { visitor: string; net: string | null },
  audio: Uint8Array,
  mediaType: string
): Promise<Heard> {
  const sql = db();
  try {
    const [used] = await sql<{ mine: number; net: number; all: number }[]>`
      select coalesce(sum(seconds) filter (where visitor = ${who.visitor}), 0)::int as mine,
        coalesce(sum(seconds) filter (where net = ${who.net}), 0)::int as net,
        coalesce(sum(seconds), 0)::int as all
      from stream.voice where created_at > now() - interval '1 day'`;
    if (used.mine >= MINE || used.net >= NET || used.all >= ALL) {
      return { state: "full" };
    }
    const { text, seconds } = await transcribe(audio, mediaType);
    await sql`insert into stream.voice (visitor, net, seconds)
      values (${who.visitor}, ${who.net}, ${seconds})`;
    return { state: "ok", text };
  } finally {
    await sql.end();
  }
}

async function transcribe(audio: Uint8Array, mediaType: string) {
  const own = process.env.AI_GATEWAY_API_KEY?.trim();
  const key = own || process.env.VERCEL_OIDC_TOKEN?.trim();
  if (!key) {
    throw new Error("no gateway key");
  }
  // 我们装的 AI SDK 还没有这个接口，直接发请求；格式照 @ai-sdk/gateway 4 的。
  const res = await fetch(
    "https://ai-gateway.vercel.sh/v4/ai/transcription-model",
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "ai-gateway-auth-method": own ? "api-key" : "oidc",
        "ai-gateway-protocol-version": "0.0.1",
        "ai-transcription-model-specification-version": "4",
        "ai-model-id": MODEL,
      },
      body: JSON.stringify({
        audio: Buffer.from(audio).toString("base64"),
        mediaType,
      }),
      signal: AbortSignal.timeout(25_000),
    }
  );
  if (!res.ok) {
    throw new Error(
      `gateway ${res.status} ${(await res.text()).slice(0, 200)}`
    );
  }
  const reply = (await res.json()) as {
    text?: string;
    durationInSeconds?: number;
  };
  return {
    text: (reply.text ?? "").trim(),
    seconds: Math.max(1, Math.ceil(reply.durationInSeconds ?? 60)),
  };
}
