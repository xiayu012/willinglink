import assert from "node:assert/strict";
import { honest } from "./claimed";
import { gateLetters, holdLetter, letterSentences } from "./letter-gate";
import cases from "./letter-judge.cases.json";
import { judgeSentences } from "./letter-judge";
import { ownLetter } from "./own-letter";

const wrap = (body: string) => `Here is the message.\n\nSubject: About our home\n\nDear Board,\n${body}\n\nThank you,\n[Your name]`;
const run = (body: string, said: string, law = "", flagged: string[] = []) => gateLetters(wrap(body), said, law, new Set(flagged), said, new Date(), () => true); // 疑点一律当判断模型说没说过

// 判断模型说他没说过、又不是在讲他干过什么的句子：留在信里，一个字不动，列出来请他核对。
const made = "The notice from the board never reached anyone here.";
const half = run(`${made} Please reply.`, "My fence.", "", [made]);
assert.deepEqual(half, { text: wrap(`${made} Please reply.`), blanks: 0, check: [made], removed: [] });
const two = run(`${made} Please reply.\n\nThe rule is unfair to me.\n\n${made}`, "My fence.", "", ["The rule is unfair to me.", made]);
assert.deepEqual(two.check, [made, "The rule is unfair to me."], "按信里的先后，不重复");
// 信外面的话不动、不问。
const outside = `I sent nothing yet.\n\n> Dear Board,\n> ${made} Please reply.\n> Thank you,`;
assert.ok(!letterSentences(outside).includes("I sent nothing yet."));
assert.ok(letterSentences(outside).includes(made));
assert.ok(ownLetter(gateLetters(outside, "x", "", new Set([made])).text));
assert.deepEqual(letterSentences("No letter here. I paid $5."), []);

// 抬头行尾没标点、只用一行占位收尾的信也要认出来（q1nk9m：替人认了残疾的那封，原来 0 句送审）。
const claim = "I am a person with a disability.";
const bare = `To the Board of Directors and the manager\n\n${claim} Please reply.\n\n[Your name, address, date]`;
assert.ok(letterSentences(bare).includes(claim));
assert.deepEqual(gateLetters(bare, "My HOA wants my dog gone.", "", new Set([claim])).check, [claim]);
assert.deepEqual(letterSentences("To the board this would be a surprise. Send it anyway."), []);

// 主题行和机构名里连着的大写词不是人名（同 10 帖误伤 10 处）；他说的 $10k 就是 $10,000。
const caps = "Subject: Request for Reasonable Accommodation\n\nDear Board,\nI will write to the Department of Business and Professional Regulation about the $10,000.\n\nThank you,\n[Your name]";
assert.deepEqual(gateLetters(caps, "They want roughly $10k from me.", ""), { text: caps, blanks: 0, check: [], removed: [] });
assert.equal(run("Please answer within [14/30] days.", "x").blanks, 0, "方括号里的空不动");

// 日期、钱、带头衔的名字仍由代码核对，只换那个词。
const three = run("President Smith told me the fee is $1,000.\nPlease ask the president to answer by January 7, 2027.", "I am the new treasurer.");
assert.ok(!/Smith|1,000|January/.test(three.text.replace(/\[[^\]]*\]/g, "")) && three.text.includes("ask the president"), three.text);
// 带空的句子里说事实的照样列，只是请对方办事的不列（2026-12-26“逐句确认是不是每一句都进了核对清单”）。
assert.deepEqual(run("I paid on [date]. Please reply by [date].", "x", "", ["I paid on [date].", "Please reply by [date]."]).check, ["I paid on [date]."]);
const paid = "I paid the $250 fine on March 3.\nPlease send me a receipt for Unit 12.";
assert.deepEqual(run(paid, "I paid a $250 fine on March 3. I am in unit 12."), { text: wrap(paid), blanks: 0, check: [], removed: [] });
const law = run("Please follow Fla. Stat. §720.303(4).\nPlease follow Section 4.2 of the CC&Rs.", "Florida HOA.");
assert.ok(law.text.includes("§720.303(4)") && law.text.includes("Section [number] of the CC&Rs"), law.text);
// 法定上限：读到的材料里有这个数才留。
const cap = "Also, a fine may not exceed $100 per violation.";
assert.equal(run(cap, "My HOA fined me $250.", "A fine may not exceed $100 per violation.").blanks, 0);
assert.ok(run(cap, "My HOA fined me $250.").text.includes("[amount]"));
assert.equal(run("Your half comes to $320.\nPlease pay me $320.", "Total is about $640.").blanks, 0);
assert.ok(run("Please withdraw the $100.00 fine.", "I got a $100 fine.").blanks === 0);
assert.equal(run("The notice was mailed on December 15.", "通知是 12 月 15 号邮寄的。").blanks, 0);

// 中文写的钱数和日期。
const zh = "要交一万二，我十二月三号发过邮件，三月初五又发了一次，另一笔四千五，还有1.5万。";
for (const x of ["$12,000", "$4,500", "$15,000", "December 3", "March 5"]) assert.equal(run(`The figure is ${x}.`, zh).blanks, 0, x);
assert.equal(run("The figure is $12,500.", zh).blanks, 1);

// 没核对过的信不因为“我发过”被改（claimed.ts 认信头）。
for (const s of ["Send this:\n\nSubject: Roof leak\n\nI have sent photos before.", "Send this:\n\nTo the Board of Directors,\n\nI have sent photos before."]) assert.ok(honest(s, [], [], false, true).includes("I have sent photos before."));

// 问法和输入格式照电脑串的脚本；假回应按考题答案给。
(async () => {
  for (const c of cases) {
    const list = c.sentences.map(([, s]) => s);
    const fake = (async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      assert.equal(body.input, `Today: ${new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })}.\n\nWhat the person said:\n${c.said}`);
      assert.ok(body.questions[0].type === "predicate" && body.questions[0].instructions.startsWith(`Sentence in a letter written for them: "${list[0]}"\n`));
      return { ok: true, json: async () => ({ answers: c.sentences.map(([want], i) => ({ name: `s${i}`, probability: want === "B" ? 0.9 : 0.1 })), provider_metadata: { gateway: { cost: "0.001" } } }) };
    }) as unknown as typeof fetch;
    const got = await judgeSentences(c.said, list, { request: fake, key: "k" });
    assert.deepEqual([got.ok, got.usd, [...got.flagged]], [true, 0.001, c.sentences.filter(([w]) => w === "B").map(([, s]) => s)]);
  }
  let calls = 0;
  const refused = (async () => { calls++; return { ok: false, status: 402, text: async () => "no funds" }; }) as unknown as typeof fetch;
  assert.deepEqual(await judgeSentences("x", ["y"], { request: refused, key: "k" }), { flagged: new Set(), unsaid: new Set(), usd: 0, ok: false });
  assert.equal(calls, 1);
  const short = (async () => ({ ok: true, json: async () => ({ answers: [] }) })) as unknown as typeof fetch;
  assert.equal((await judgeSentences("x", ["y"], { request: short, key: "k" })).ok, false);
  assert.deepEqual(letterSentences("Dear Board,\nBoard meeting.\nContracts and invoices.\nRead-only export only.\n董事会会议。\nI paid the whole assessment.\n我上周已经交清了会费。\n\nSincerely,\n[Your name]"), ["I paid the whole assessment.", "我上周已经交清了会费。"]);
  console.log("ok: letter-gate");
  process.exit(0);
})();

// 2026-12-27：信里只写他说过的事。
{
  const only = (body: string, words: string, flagged: string[] = []) => gateLetters(`Dear Board,\n\n${body}\n\nSincerely,\nPat`, words, "", new Set(flagged), words, new Date(), () => true);
  // 判断模型点名的留在信里，列出来请他核对；它会看错，他说过的要紧话不能跟着没了。
  const filed = "I have filed a formal nuisance complaint with the county.", told = "I received no notice of this increase.";
  for (const x of [filed, told]) { const got = only(`The noise continues. ${x}`, "Today I decided to file", [x]); assert.ok(got.text.includes(x) && got.check.includes(x) && !got.removed.length); }
  const paid = only("The repair was needed, supported by the enclosed receipts/invoices.", "The repair was needed");
  assert.ok(paid.text.includes("The repair was needed.") && !/receipts/.test(paid.text));
  // 判断模型没点名的留着；点名但只是请求或打算的不删。
  assert.ok(only(filed, "I filed it").text.includes("filed"));
  const ask = "I need a written reply.";
  assert.ok(only(ask, "please answer", [ask]).text.includes(ask));
}

// 边写边显示：信头起往后不送。
{
  const shown: string[] = [];
  const hear = holdLetter((x) => shown.push(x));
  for (const x of ["Here is what I did. ", "It is ready.\n\nDear Board,\n", "I have filed a complaint.\n"]) hear(x);
  assert.equal(shown.join(""), "Here is what I did. It is ready.\n\n");
}
