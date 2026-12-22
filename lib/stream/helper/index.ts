import "server-only";

// 右下角的客服机器人（老板 2026-12-22）：一个入口办所有事。办事型：快、短、办完就走，不陪聊。
// 能做的都是他自己的事：记意见、看自己的图、收回或公开、解释钱。办不到的照实说，并记成意见。
// 它说什么怎么说，交给模型；这里只给事实和动作。
import { gateway, type GatewayMessage } from "@/lib/fretgone/brain/gateway";
import {
  dollars,
  GIFT,
  LINK_FEE,
  CREATOR_FEE,
  SCENE_FEE,
  TOP_UP,
} from "../credit/prices";
import { look } from "../credit";
import { paying } from "../credit/open";
import { db } from "../person";
import { publishScene } from "../produce/scene";

const MODEL = process.env.STREAM_HELPER_MODEL?.trim() || "openai/gpt-6-luna";
/** 一个人一天最多说这么多句；全站一天这么多句（一句大约 0.1 美分） */
const MINE = 40;
const ALL = 3000;

const FACTS =
  () => `You are the help assistant inside WillingLink, a picture feed (willinglink.com). You get things done for the person in front of you. Answer in their language. Keep it to one or two short sentences, then stop. No small talk.

Facts about WillingLink:
- People swipe AI pictures. A like teaches the feed what to show next. The clapperboard button lets them describe a picture to make, by typing or speaking.
- No email or password. The site knows a person by this browser; they can save Face ID (or fingerprint, or phone lock) so a new phone can find their pictures again.
- Profile shows pictures they made, liked and published. Publishing puts a picture they made into the public feed; they can take it back any time.
- Downloads come without the watermark shown in the feed. Every picture carries an invisible AI-made label, as California law requires.
- Reporting: the flag button on a picture.
- You cannot delete pictures yet: offer to take it out of the public feed, and note the wish.`;
const MONEY = `
Money (only for people who see prices):
- Everyone starts with ${dollars(GIFT)}, usable only here. A download costs ${dollars(LINK_FEE)}, plus ${dollars(CREATOR_FEE)} that goes to the creator when another person made it with the clapperboard. Making a picture costs ${dollars(SCENE_FEE)}, only if it gets drawn. Your own pictures and pictures you already downloaded are free.
- Adding money: Apple Pay, debit card or bank (through Coinbase, ${dollars(TOP_UP)} each time), or sending USDC from Cash App, Robinhood, Coinbase or another app, on any network except Solana.
- The money sits in the person's own wallet. We cannot move it or get it back for them.`;

const tools = (money: boolean) => [
  {
    type: "function",
    function: {
      name: "note",
      description:
        "Write down feedback, a wish, a complaint, or anything you could not do, word for word, so the owner reads it.",
      parameters: {
        type: "object",
        properties: { text: { type: "string" } },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "my_pictures",
      description:
        "List the pictures this person made with the clapperboard, newest first, with whether each is public.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "set_public",
      description:
        "Publish one of this person's own pictures to the public feed, or take it back. Use the id from my_pictures or the picture on screen.",
      parameters: {
        type: "object",
        properties: { id: { type: "string" }, public: { type: "boolean" } },
        required: ["id", "public"],
      },
    },
  },
  ...(money
    ? [
        {
          type: "function",
          function: {
            name: "my_money",
            description:
              "This person's money: what is left, the free starting money, wallet, and their last downloads and pictures made with what each cost.",
            parameters: { type: "object", properties: {} },
          },
        },
      ]
    : []),
];

type Said = { role: "user" | "assistant"; content: string };
export type HelperReply = { text: string } | { full: true };

export async function help(
  visitor: string,
  said: Said[],
  onScreen: string | null
): Promise<HelperReply> {
  const sql = db();
  try {
    const [used] = await sql<{ mine: number; all: number }[]>`
      select count(*) filter (where visitor = ${visitor})::int as mine, count(*)::int as all
      from stream.helper where kind = 'turn' and created_at > now() - interval '1 day'`;
    if (used.mine >= MINE || used.all >= ALL) {
      return { full: true };
    }
    await sql`insert into stream.helper (visitor, kind) values (${visitor}, 'turn')`;
    const money = paying(visitor);
    const run = async (name: string, args: Record<string, unknown>) => {
      switch (name) {
        case "note": {
          const text = String(args.text ?? "").slice(0, 2000);
          await sql`insert into stream.helper (visitor, kind, text) values (${visitor}, 'note', ${text})`;
          return { saved: true };
        }
        case "my_pictures": {
          const rows = await sql<
            { id: string; words: string; published: boolean; at: Date }[]
          >`
            select s.id::text, s.words, s.published_at is not null as published, s.created_at as at
            from stream.scene s join stream.image i on i.artifact_id = s.id
            where s.visitor = ${visitor} order by s.created_at desc limit 12`;
          return { pictures: rows, where: "Profile, first tab" };
        }
        case "set_public": {
          const id = String(args.id ?? "");
          if (!/^[0-9a-f-]{36}$/.test(id)) {
            return { error: "no such picture" };
          }
          const reply = await publishScene(visitor, id, args.public === true);
          return (
            reply ?? { error: "not this person's picture, or not drawn yet" }
          );
        }
        case "my_money": {
          if (!money) {
            return { error: "no prices for this person" };
          }
          const now = await look(visitor, []);
          const recent = await sql<
            { kind: string; cents: number; gift: number; at: Date }[]
          >`
            (select 'download' as kind, cents, gift_cents as gift, created_at as at from stream.download
              where visitor = ${visitor} and cents > 0 order by created_at desc limit 8)
            union all
            (select 'made a picture', cents, gift_cents, created_at from stream.scene
              where visitor = ${visitor} and cents > 0 order by created_at desc limit 8)
            order by at desc limit 10`;
          return {
            left: dollars(now.left),
            startingMoneyLeft: dollars(now.gift),
            inWallet: dollars(now.purse.total),
            recent: recent.map((r) => ({
              what: r.kind,
              cost: dollars(r.cents),
              paidWithStartingMoney: dollars(r.gift),
              at: r.at,
            })),
          };
        }
      }
      return { error: "unknown" };
    };
    const messages: GatewayMessage[] = said.slice(-10).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1500),
    }));
    for (let step = 0; step < 4; step++) {
      const out = await gateway({
        system: FACTS() + (money ? MONEY : ""),
        note: `The picture on screen: ${onScreen ?? "none"}`,
        messages,
        tools: tools(money),
        model: MODEL,
        maxTokens: 400,
        timeout: 25_000,
      });
      if (!out) {
        break;
      }
      messages.push(out.message);
      const calls = out.message.tool_calls ?? [];
      if (!calls.length) {
        return { text: (out.message.content ?? "").trim() };
      }
      for (const call of calls) {
        const args = (() => {
          try {
            return JSON.parse(call.function.arguments) as Record<
              string,
              unknown
            >;
          } catch {
            return {};
          }
        })();
        const result = await run(call.function.name, args).catch((error) => ({
          error: (error as Error).message.slice(0, 200),
        }));
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      }
    }
    return { text: "" };
  } finally {
    await sql.end();
  }
}
