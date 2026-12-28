// 信写好以后，代码不许把他说过的真事改掉（2026-12-28）：证据、日期、钱数看意思不看字面；以前写过的信校信的和判断模型都看得到。
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BrainState } from "./brain";
import { proofread } from "./case-file";
import { earlierLetters, shownCall } from "./chat-state";
import { noBlanks, toFill } from "./no-blanks";
import { ownLetter } from "./own-letter";
import { ANSWERED, ownCameIn } from "./own-words";
import { settler, type Settled } from "./settle-letter";
import { gateReply, saidWhen } from "./web-path";
import { judgeSentences } from "./letter-judge";
import { smsCaseTurn } from "@/lib/fretgone/sms-case";

process.env.AI_GATEWAY_API_KEY = "test";
const NOW = new Date("2026-12-28T20:00:00Z");
type Seen = { input: string; questions: string[] };
/** 假的判断模型：unsaid 说哪些问话答“他没说过”；down 是问不成。 */
const judged = async <T>(unsaid: (question: string, input: string) => boolean, work: (seen: Seen[]) => Promise<T>, down = false): Promise<T> => {
  const real = globalThis.fetch, seen: Seen[] = [];
  globalThis.fetch = (async (_u: unknown, init: { body: string }) => {
    const b = JSON.parse(init.body) as { input: string; questions: { name: string; instructions: string }[] };
    seen.push({ input: b.input, questions: b.questions.map((q) => q.instructions) });
    return down ? new Response("no", { status: 402 }) : new Response(JSON.stringify({ answers: b.questions.map((q) => ({ name: q.name, probability: unsaid(q.instructions, b.input) ? 0.9 : 0.1 })) }));
  }) as never;
  try { return await work(seen); } finally { globalThis.fetch = real; }
};
const letter = (body: string, subject = "What happened") => `Subject: ${subject}\n\nTo the Board of Directors:\n\n${body}\n\nSincerely,\n[Your name]`;
const gate = (said: string, text: string, now = NOW) => gateReply({ text, state: { drafts: [], messages: [{ role: "user", content: said }] } as BrainState, steps: [] as string[] }, 1, undefined, [], now);
const WIFE = "My wife recorded the entire incident on video, and I can provide a copy of the recording on request.";

test("证据：他用中文说过的留下，没说过的删句，都在同一次里问", async () => {
  await judged(() => false, async (seen) => {
    const got = await gate("我妻子把整个过程都录了下来。", letter(WIFE));
    assert.ok(got.reply.text.includes(WIFE) && !got.removed.length, got.reply.text);
    assert.equal(seen.length, 1);
    assert.ok(seen[0].questions.some((q) => q.includes('the person has "recording"')), seen[0].questions.join("\n"));
  });
  await judged((q) => q.includes('has "'), async () => {
    const got = await gate("他站在我家门口骂人。", letter(`He shouted at my door. ${WIFE}`));
    assert.deepEqual(got.removed, [WIFE]);
    assert.ok(!got.reply.text.slice(got.reply.text.indexOf("Subject:")).includes("recorded"));
  });
});

test("日期：“昨天”和 yesterday 算得出的留下；判断模型知道今天几号；编的照挖", async () => {
  for (const said of ["他昨天又出来骂孩子。", "He came out and yelled at the kids again yesterday."]) await judged(() => false, async (seen) => {
    const text = letter("On December 27, 2026, he yelled at my children.", "Conduct on December 27, 2026");
    const got = await gate(said, text);
    assert.equal(got.reply.text, text);
    assert.equal(seen.length, 1);
    assert.ok(seen[0].input.startsWith("Today: 2026-12-28.\n\nWhat the person said:\n"), seen[0].input);
    assert.ok(seen[0].questions.some((q) => q.includes('the date "December 27, 2026"')));
  });
  await judged((q) => q.includes('the date "') || q.includes('the amount "'), async () => {
    const got = await gate("He yelled at the kids.", letter("On November 3, 2026, he yelled. I paid $900 for it."));
    assert.ok(got.reply.text.includes("On [date], he yelled. I paid [amount] for it."), got.reply.text);
    assert.equal(got.blanks, 2);
  });
});

test("写信的日子不问也不挖，也不为它叫改信的 AI", async () => {
  const today = new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" });
  await judged((q) => q.includes('the date "'), async (seen) => {
    let rewrites = 0;
    const text = `Subject: Rules, ${today}\n\n${today}\n\nTo the Board of Directors:\n\nPlease send me the current rules.\n\nSincerely,\n[Your name]`;
    const got = (await settler(undefined, "They will not give me the rules.", undefined, (r, from, said) => noBlanks(r, from, said, async () => { rewrites++; return null; }))(text)) as Settled;
    assert.equal(got.letter, text);
    assert.equal(rewrites, 0);
    assert.ok(!seen[0].questions.some((q) => q.includes("the date")));
    const own = ownLetter(text)!;
    assert.equal(toFill(own.subject, own.body), 0);
  });
});

test("钱数：四百五十块就是 $450；字面对得上的不问", async () => {
  await judged(() => false, async (seen) => {
    const text = letter("They charged me $450.");
    assert.equal((await gate("他们收了我四百五十块。", text)).reply.text, text);
    assert.ok(seen[0].questions.some((q) => q.includes('the amount "$450"')));
    await gate("They charged me $450.", text);
    assert.ok(!seen[1].questions.some((q) => q.includes("the amount")));
  });
});

test("判断模型没答上：什么都不删、不挖，只说没核对过", () => judged(() => true, async () => {
  const text = letter(`On November 3, 2026, I paid $900 at 12 Elm Street. ${WIFE}`);
  const got = await gate("He yelled at the kids.", text);
  assert.ok(got.unchecked && got.reply.text.endsWith(text) && !got.removed.length && !got.blanks, got.reply.text);
}, true));

/** 前两回合：先给治安官写了一封，里面编了一笔 $900；第二回合说寄了。 */
const SHERIFF = "On November 3, 2026, he broke my $900 window.";
const wrote = (id: string, to: string, subject: string, text: string) => [
  { role: "assistant" as const, content: [{ type: "tool-call" as const, toolCallId: id, toolName: "write_letter", input: { to, subject, text } }] },
  { role: "tool" as const, content: [{ type: "tool-result" as const, toolCallId: id, toolName: "write_letter", output: { type: "text" as const, value: shownCall } }] },
];
const past: BrainState = { drafts: [], messages: [{ role: "user", content: "He came at us with an axe yesterday." }, { role: "assistant", content: "Send this." }, { role: "user", content: "寄了。他昨天又来了。" }, { role: "assistant", content: "Noted." }], chat: { seen: 4, messages: [
  { role: "user", content: "Today: 2026-12-20.\nThe state they named: Utah.\n\nHe came at us with an axe yesterday.\n\nWhat it turns on: x" },
  ...wrote("a", "Sheriff's Office", "Written complaint", `To the Sheriff:\n\n${SHERIFF}\n\nSincerely,\n[Your name]`),
  ...wrote("b", "", "Request for prosecution", "To the County Attorney:\n\nPlease prosecute.\n\nSincerely,\n[Your name]"),
  { role: "assistant", content: [{ type: "text", text: "Send this." }] },
  { role: "user", content: "Today: 2026-12-24.\n\n寄了。他昨天又来了。" },
  { role: "assistant", content: [{ type: "text", text: "Noted." }] },
] } };

test("以前写过的信：只给日子、收信人、主题；这一回合正写的不算；每句话标着哪天说的", () => {
  const list = earlierLetters({ ...past, messages: [...past.messages, { role: "user", content: "Write again." }] });
  assert.ok(list.includes('- 2026-12-20, to Sheriff\'s Office, subject "Written complaint"') && list.includes('to the County Attorney, subject "Request for prosecution"'), list);
  assert.ok(!list.includes("$900") && !list.includes("November 3"));
  // 出口那一道：来往里最后一回合的信就是正在核的这封。
  const now = { ...past, messages: [...past.messages, { role: "user" as const, content: "x" }, { role: "assistant" as const, content: "y" }], chat: { seen: 6, messages: [...past.chat!.messages, { role: "user" as const, content: "Today: 2026-12-28.\n\nx" }, ...wrote("c", "Mayor", "New one", "To the Mayor:\n\nHi.")] } };
  assert.ok(!earlierLetters(now).includes("Mayor") && earlierLetters(now).includes("Sheriff"));
  assert.equal(earlierLetters(undefined), "");
  const said = saidWhen({ ...past, messages: [...past.messages, { role: "user", content: "Write again." }] }, ["Write again."], NOW);
  assert.equal(said, "Said on 2026-12-20:\nHe came at us with an axe yesterday.\n\nSaid on 2026-12-24:\n寄了。他昨天又来了。\n\nSaid today, 2026-12-28:\nWrite again.");
  assert.equal(saidWhen({ drafts: [], messages: [{ role: "user", content: "Hi there." }] }, ["Hi there."], NOW), "Hi there.");
});

test("第三回合：“我之前给治安官寄过投诉”留下；以前信里编的钱数和日期不能给自己作证", async () => {
  const TRUE = "I previously sent a written complaint to the Sheriff's Office and a request for prosecution to your office.";
  // 校信的：看不到以前那两封，就会当成编的改掉。
  let prompt = "";
  const call = (async (a: { messages: { content: string }[] }) => {
    prompt = a.messages[0].content;
    return { usd: 0, message: { role: "assistant", content: null, tool_calls: prompt.includes("to Sheriff's Office") && prompt.includes("Request for prosecution") ? [] : [{ id: "1", type: "function", function: { name: "correct_letter", arguments: JSON.stringify({ changes: [{ sentence: TRUE, instead: "I previously sent a letter." }] }) } }] } };
  }) as never;
  const state = { ...past, messages: [...past.messages, { role: "user" as const, content: "Now write to the county attorney again." }] };
  const text = letter(`${TRUE} ${SHERIFF}`);
  assert.equal((await proofread(text, [], saidWhen(state), call, earlierLetters(state))).letter, text);
  assert.ok(!prompt.includes("What was found:") && prompt.split("$900").length === 2, prompt);
  assert.ok((await proofread(text, [], saidWhen(state), call)).letter.includes("I previously sent a letter."));
  assert.ok((await proofread(text, ["A fact."], "x", call)) && prompt.includes("What was found:\n\n- A fact."));
  // 判断模型：疑点在它看到的材料里找不到，就是没说过。
  await judged((q, input) => { const what = /the (?:date|amount) "([^"]+)"/.exec(q)?.[1]; return what ? !input.includes(what) : q.includes("previously sent") && !input.includes("Sheriff's Office"); }, async () => {
    const got = await gateReply({ text, state, steps: [] as string[] }, state.messages.length, undefined, [], NOW);
    assert.ok(got.reply.text.includes(TRUE) && !got.check.includes(TRUE), got.check.join());
    assert.ok(got.reply.text.includes("On [date], he broke my [amount] window."), got.reply.text);
  });
});

test("通知里带着 AI 以前写的信：不算他说过的话，照片记录照算", () => {
  const notice = "This is an automatic notice, not typed by the person: they have added photos.\n\nDear Board,\nI paid $900.\n\nTheir photo record, times in US Pacific:\n\n1. Dec 24, 2026: padlock";
  const own = ownCameIn({ entries: [`Came in:\n"""\n${notice}\n"""`, `Came in:\n"""\n${ANSWERED}\nNo.\n"""`, 'Came in:\n"""\nHi.\n"""'] }).join("\n");
  assert.ok(own.includes("padlock") && own.includes("Hi.") && !own.includes("$900") && !own.includes("No."), own);
});

test("邮件：以前几封没记日子，这次新写的是今天说的", () => {
  const mail = "Our emails with them, oldest first:\nThey wrote (Gate):\nIt broke yesterday.\n---\nWe sent (Re: Gate):\nYou paid $500.\n\nWhat they just wrote:\nRe: Gate\n\nIt broke again yesterday.";
  const said = saidWhen({ drafts: [], messages: [{ role: "user", content: mail }] }, ["It broke yesterday.\nRe: Gate\n\nIt broke again yesterday."], NOW);
  assert.equal(said, "Said earlier, the day is not recorded:\nIt broke yesterday.\n\nSaid today, 2026-12-28:\nRe: Gate\n\nIt broke again yesterday.");
});

test("短信走的老路：他用中文说过的证据，信不退回去改，出口问过判断模型照留", async () => {
  let work = 0;
  const call = (async (a: { tools: { function: { name: string } }[]; messages: { content?: string }[] }) => {
    const has = (n: string) => a.tools.some((t) => t.function.name === n);
    if (has("put_in_file")) { work++; return { usd: 0, message: { role: "assistant", content: null, tool_calls: [{ id: `w${work}`, type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ who: "an owner", point: "P", facts: [], letter: letter(WIFE) }) } }] } }; }
    return { usd: 0, message: { role: "assistant", content: has("correct_letter") ? "NOTHING" : "It is ready." } };
  }) as never;
  await judged(() => false, async (seen) => {
    const got = await smsCaseTurn("我妻子把整个过程都录了下来。帮我写信给董事会。", undefined, {}, call);
    assert.equal(work, 1);
    assert.ok(got.file?.entries.at(-1)?.includes(WIFE), JSON.stringify(got.file));
    assert.ok(seen.some((s) => s.questions.some((q) => q.includes('has "recording"'))));
  });
});

test("判断模型的问话原样", () => judged(() => false, async (seen) => {
  await judgeSentences("Hi.", ["A."], { now: NOW, earlier: "E", doubts: [{ kind: "evidence", what: "photos", sentence: "S." }, { kind: "date", what: "May 3", sentence: "S." }, { kind: "amount", what: "$9", sentence: "S." }] });
  assert.equal(seen[0].input, "Today: 2026-12-28.\n\nWhat the person said:\nHi.\n\nE");
  assert.ok(seen[0].questions[0].startsWith('Sentence in a letter written for them: "A."\nThis sentence claims that something already happened'));
  assert.deepEqual(seen[0].questions.slice(1).map((q) => q.split("\n")[1]), [
    'This sentence says that the person has "photos" or can provide it. They did not say so, and it does not follow from what they said.',
    'The person did not give the date "May 3", and it does not follow from what they said and the day they said it. A date the letter sets for an answer is not such a date.',
    'The person did not give the amount "$9", and it does not follow from what they said.',
  ]);
}));
