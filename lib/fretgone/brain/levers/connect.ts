// 招的药房接到卷宗那条路上（jimmy 2026-12-27 同意试一版）。只有团队测试带 levers: true 才有；别人一切照旧。
// 工具说明只说它做什么，不写什么时候该用。出口把关：信里用了招带来、没读过原文或不是他州的条号，退回改一次。
import { citations } from "../cited";
import { stateNamed } from "../states";
import type { findLevers } from "./find";
import type { FindFlow } from "./flow";

export type FindLevers = (want: string, o: { state?: string; said: string }) => ReturnType<typeof findLevers>;
/** 这一轮给它什么：find 在就是药房（翻招的手）；不在就是书架（brain.ts SHELF_TOOLS）。两边都带“他可能在哪”的线索（只当猜测）。 */
export type Levers = { find?: FindLevers; clues: string[]; /** 先想后给：第一回合先不给工具写关键点（case-file.ts）。 */ after?: boolean; /** 信写完再递：按意思找一个对题的功能，把它的整套做法递过去（flow.ts、case-file.ts）。 */ flow?: FindFlow };

/** 测试开关：团队、测试请求，再明写 levers: true（药房）、"shelf"（书架），或它们的 "-after"（先想后给），三样都要。 */
const MODES = new Map<unknown, { find: boolean; after: boolean; flow?: boolean }>([["flow", { find: false, after: false, flow: true }], [true, { find: true, after: false }], ["shelf", { find: false, after: false }], ["levers-after", { find: true, after: true }], ["shelf-after", { find: false, after: true }]]);
export const leversOn = (team: boolean, body: { test?: unknown; levers?: unknown }) => (team && body.test === true ? MODES.get(body.levers) : undefined);

export const FIND_LEVER = { type: "function" as const, function: { name: "find_lever", description: "Find ways to get the other side to act. Say in your own words what you want.", parameters: { type: "object", properties: { want: { type: "string" } }, required: ["want"] } } };

const nums = (text: string) => citations(text).map((r) => r.num);
const used = (letter: string, cite: string) => {
  const own = nums(cite);
  return own.length ? nums(letter).some((n) => own.includes(n)) : letter.includes(cite);
};

/** 一个回合用一个。said：他自己说过的话（认州、翻招都只认这个，线索不算）。known：读过原文的条号记进去，出口核条号时认。 */
export function leverHand(find: FindLevers, said: string, known: string[], steps: string[]) {
  const named = stateNamed(said), state = named.length === 1 ? named[0] : undefined;
  const laws = new Map<string, { ok: boolean; ids: string[] }>();
  return {
    async use(args: Record<string, unknown>) {
      const want = String(args.want ?? "").trim().slice(0, 400);
      if (!want) return { out: { error: "say what you want" }, usd: 0 };
      const got = await find(want, { state, said });
      steps.push(`lever:ask:${want.slice(0, 200)}`, `lever:got:${got.levers.map((l) => `${l.id}@${l.score}`).join("+")}`);
      for (const { id, law } of got.levers) {
        if (!law?.cite) continue;
        const ok = law.read && law.state.toLowerCase() === state;
        const had = laws.get(law.cite);
        laws.set(law.cite, { ok: ok || Boolean(had?.ok), ids: [...(had?.ids ?? []), id] });
        // 网址打头的一段算原文（letter-law.ts originalEntries）。
        if (ok) known.push(`${law.url}\n${law.cite} ${law.note ?? ""}`);
      }
      return { out: { levers: got.levers, ...(got.none ? { none: got.none } : {}), ...(got.weak ? { weak: got.weak } : {}) }, usd: got.usd };
    },
    /** 信里第一条不能当他州法律用的招带来的条号；没有就空。 */
    wrong: (letter: string) => [...laws].find(([cite, x]) => !x.ok && used(letter, cite))?.[0] ?? "",
    /** 最后那封信里用了哪几招（认条号）。 */
    record(letter: string) {
      const ids = [...new Set([...laws].filter(([cite]) => used(letter, cite)).flatMap(([, x]) => x.ids))];
      if (laws.size) steps.push(`lever:used:${ids.join("+")}`);
    },
  };
}
