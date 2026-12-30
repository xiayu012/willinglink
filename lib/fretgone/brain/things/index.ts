// 我们能替人办的事：平时只摆一张目录，用得上哪样才翻开哪一页（jimmy 2026-12-29 同意先拿紧急维修一样试）。
// 我们的手不是按一下就完的工具，是一件要办好几天、中间几步在别人手里的事；用户也不知道有这东西。所以每样讲来龙去脉，不写“工具说明”。
// 五步的代码（chat-road.ts）只认下面这个样子，不认得任何一样的名字。加一样：写一个文件，在 THINGS 里加它。
import { randomBytes } from "node:crypto";
import { claimFile } from "./claim-file";
import { courtForms } from "./court-forms";
import { emergencyRepairs } from "./emergency-repairs";
import { letters } from "./letters";
import { askPeople, boardMeetingThing, inviteThing, ownerVoteThing } from "./neighbors";
import { photoRecord } from "./photo-record";
import { price } from "./price";

export type Thing = {
  id: string;
  /** 动手的是哪只手（hands/）：它的说明头一句不再另占目录一行。没有的，就是不用我们动手。 */
  hand?: string;
  /** 目录里的一句，一直带着：什么人用得着，最后得到什么。 */
  line: string;
  /** 翻开才看：要先有什么，接着谁做什么，做不到什么。只写事实，不教它怎么说。 */
  page: string[];
  /** 不用翻开就定得下来的（写信：七遍里七遍都翻，没有一遍因此改主意，还把抄送地址抄进了信里）：目录里只有那一句，做完了才把那一页给说话的那一步。 */
  told?: "after";
  /** 再往里一层：这一页里说到的每一样，各自再翻开一页。pick：那只手的哪个参数说的是哪一样。没翻开过那一页就动手的，先把那一页给它（chat-road.ts）。 */
  inside?: Thing[];
  pick?: string;
  /** 这个人的这件事眼下走到哪了，翻开那一刻现查。没有就回空字。given：这段对话里给每张表填过什么。 */
  now?: (key: string, given?: Record<string, object>) => Promise<string>;
  /** 由他寄出的一封信来开头的：信由 AI 写，编号、标题、抄送是代码知道的，由代码加（jimmy 2026-12-29：代码知道的不叫 AI 抄）。 */
  letter?: { /** 信里写这几个字的地方换成链接。 */ here: string; link: (ref: string) => string; sendAs: (ref: string) => SendAs };
};
/** 他点发送那一刻才加上的：标题前后各加什么、抄送谁、记在哪本账上。 */
export type SendAs = { before: string; after: string; cc: string; flow: string; ref: string };

export const THINGS: Thing[] = [letters, photoRecord, claimFile, emergencyRepairs, courtForms, askPeople, ownerVoteThing, boardMeetingThing, inviteThing, price];
/** 连里面那一层一起。 */
const every = (things: Thing[]): Thing[] => things.flatMap((t) => [t, ...(t.inside ?? [])]);
/** 这只手这一次动的是里面哪一样。 */
export const insideFor = (hand: string, args: Record<string, unknown>, things = THINGS) => things.filter((t) => t.hand === hand).flatMap((t) => (t.inside ?? []).filter((x) => x.id === args[t.pick ?? ""]))[0];

/** 写信那次调用说它是用来开哪一样的：换上链接，记下编号。没说的、说错的原样。 */
export function startedBy(starts: unknown, text: string, ref = randomBytes(4).toString("hex"), things = THINGS): { text: string; starts?: string; ref?: string } {
  // 信里写着那个链接的空，就是开它的信：忘了说是哪一样，也照样换上链接（2026-12-29 小模型写的那封就忘了）。
  const thing = things.find((t) => t.id === starts && t.letter) ?? things.find((t) => t.letter && text.includes(t.letter.here)), by = thing?.letter;
  if (!thing || !by) return { text };
  const link = by.link(ref);
  return { text: text.includes(by.here) ? text.replaceAll(by.here, link) : `${text.trimEnd()}\n\n${link}`, starts: thing.id, ref };
}
export const sendAs = (x: { starts?: unknown; ref?: unknown }): SendAs | undefined => (/^[a-z0-9]{8}$/.test(String(x.ref)) ? THINGS.find((t) => t.id === x.starts)?.letter?.sendAs(String(x.ref)) : undefined);
export const LETTER_STARTS_THINGS = THINGS.filter((t) => t.letter).map((t) => t.id);

export const ABOUT = "read_about";
export const aboutTool = {
  type: "function" as const,
  function: {
    name: ABOUT,
    description: "How one of the things we can do really goes: what has to be there first, who does what next, what it cannot do, and where it stands for this person now. Read it when that thing may fit, before you decide on it.",
    parameters: { type: "object", properties: { which: { type: "string", enum: every(THINGS).filter((t) => !t.told).map((t) => t.id) } }, required: ["which"] },
  },
};

/** 目录：手上这几只手，讲过来龙去脉的用自己那一句，别的照旧用说明的头一句。 */
export const menu = (hands: { name: string; first: string }[], things = THINGS) => {
  // 翻不了页的渠道，照旧用说明的头一句；手不在手上的那样不列。
  const open = hands.some((h) => h.name === ABOUT), here = open ? things.filter((t) => !t.hand || hands.some((h) => h.name === t.hand)) : [], told = new Set(here.map((t) => t.hand));
  return [...hands.filter((h) => h.name !== ABOUT && !told.has(h.name)).map((h) => `- ${h.first}`), ...here.map((t) => (t.told ? `- ${t.line}` : `- ${t.id}: ${t.line}`))];
};

export async function readAbout(which: unknown, key: string, things = THINGS, given?: Record<string, object>): Promise<Record<string, unknown>> {
  const thing = every(things).find((t) => t.id === which);
  if (!thing) return { error: `no such thing; there is: ${things.map((t) => t.id).join(", ")}` };
  const now = await thing.now?.(key, given).catch((e) => { console.warn("about: status not read", thing.id, e instanceof Error ? e.message.slice(0, 120) : "unknown"); return "we could not look that up just now"; });
  return { about: thing.id, how_it_goes: thing.page, ...(now === undefined ? {} : { where_it_stands: now || "not started" }) };
}
