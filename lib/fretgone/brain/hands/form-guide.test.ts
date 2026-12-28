import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { ModelMessage } from "ai";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { formAttachments } from "@/workers/gmail/hand-forms.mjs";
import { HARASSMENT_PDF } from "@/workers/gmail/harassment-pdf-fields.mjs";
import { hearHands } from "../case-file";
import { hands } from "./connect";
import { earlierFacts, fillFormTool, run } from "./fill-form";
import { FORM_NAMES, type FormName, namesOf } from "./form-guide";

// 缺的留空、表当场给（2026-12-28）：十五张表各给一两样事实，都要出得来，空着哪几处报得对，从来不说“填好了”。
const now = new Date("2026-12-27T18:00:00Z");
const FEW: Record<FormName, { facts: Record<string, unknown>; left: string[]; state?: string }> = {
  protection_order: { facts: { relation: "neighbor" }, left: ["name", "protection_order.other", "incidents"] },
  records_small_claims: { facts: { records: ["bank statements"] }, left: ["name", "hoaName", "first_request_on"], state: "California" },
  urgent_stop: { facts: { act: "cut the oak trees" }, left: ["facts", "next", "urgent_stop.harm", "urgent_stop.place", "hoaName", "name", "home"] },
  binding_order: { facts: { issues: ["It refused to show the records."] }, left: ["hoaName", "fix"], state: "Arizona" },
  injunctive_relief: { facts: { orders: ["Fix the drain."] }, left: ["hoaName", "name", "home"] },
  tow_report: { facts: { where: "the visitor lot" }, left: ["tow_report.when", "company", "amount", "name", "home", "phone"] },
  tow_card_dispute: { facts: { where: "the visitor lot" }, left: ["tow_card_dispute.when", "company", "amount", "name", "home"] },
  tow_court: { facts: { where: "the visitor lot" }, left: ["tow_court.when", "company", "amount", "name", "home", "phone"] },
  tow_letter: { facts: { where: "the visitor lot" }, left: ["tow_letter.when", "company", "amount", "name", "home", "hoaName"] },
  court_window: { facts: { kind: "harassment" }, left: ["county"] },
  agency_complaint: { facts: { level: "local", happened: "The drain floods my unit." }, left: ["office", "agency_complaint.asked", "name", "home"] },
  small_claims: { facts: { why: "They broke my window." }, left: ["name", "home", "other", "amount", "small_claims.asked"] },
  court_claim: { facts: { orders: ["Fix the drain."] }, left: ["name", "home", "other", "events", "asked"] },
  adr_request: { facts: { dispute: "They did not fix the drain." }, left: ["name", "adr_request.other", "want", "basis"] },
  meeting_order: { facts: { items: ["Elect a new board"] }, left: ["name", "home", "meeting_order.other", "delivered", "signed", "events"], state: "North Carolina" },
};
const DONE = /填好了|已经(?:替您)?填好|filled in your|ready to file|\bcomplete[d]?\b|已完成/i;

(async () => {
  assert.equal(FORM_NAMES.length, 15);
  const { description, parameters } = fillFormTool.function, size = description.length + JSON.stringify(parameters).length;
  assert.ok(size < 3400, `说明又长回去了：${size}`);
  assert.match(description, /does not replace a letter[\s\S]*Never for answering a lawsuit/);
  for (const form of FORM_NAMES) for (const k of namesOf(form)) assert.match(k, /^\w+$/, `${form} ${k}`);

  for (const form of FORM_NAMES) {
    const { facts, left, state = "Washington" } = FEW[form], said = `I live in ${state}.`;
    const wheel = hands({ key: "", ip: "", team: true }), hear = hearHands(undefined);
    const got = await run({ form, facts }, { key: "", said }, now);
    assert.equal(got.error, undefined, form);
    assert.deepEqual([...(got.left as string[])].sort(), [...left].sort(), form);
    // 文字材料：每一处空着的都看得见；签名、日期从来不填。
    const text = String(got.document ?? "");
    if (text) {
      assert.ok(!text.includes("[~"), form);
      assert.ok(new Set(text.match(/\[[^\]\n]+\]/g)).size >= left.length, `${form}\n${text}`);
      for (const l of text.split("\n").filter((x) => /^(Signature|Date): /.test(x))) assert.match(l, /^(Signature|Date): _+(\s+Date: _+)?$/, form);
    }
    // 给 AI 的话短，不叫它追问；给他的那句说清几处、哪几处，两种话都不说填好了。
    const told = (await hear.through((n, a) => wheel[n].use(a, said))("fill_form", { form, facts })) as Record<string, unknown>;
    assert.equal((told.left_blank as string[]).length, left.length, form);
    assert.equal(told.missing, undefined, form);
    assert.match(String(told.note), /do not ask for them/, form);
    if (form !== "tow_letter" && form !== "adr_request") assert.ok(JSON.stringify(told).length < 1100, `${form} ${JSON.stringify(told).length}`);
    for (const zh of [true, false]) {
      const line = hear.lines({ zh, letter: false })[0];
      assert.doesNotMatch(line, DONE, form);
      if (form === "court_window") continue;
      if (form === "tow_letter" || form === "adr_request") assert.match(line, zh ? /方括号里的还空着/ : /in \[brackets\] is still blank/, form);
      else assert.match(line, zh ? new RegExp(`还没填完：空着 ${left.length} 处[\\s\\S]*签名、日期和宣誓的地方由您自己来`) : new RegExp(`not finished: ${left.length} blanks are left[\\s\\S]*Signing, dating and swearing to it are yours`), form);
    }
    // 不认得的名字、一样事实都没有。
    assert.match(String((await run({ form, facts: { ...facts, madeUp: "x" } }, { key: "", said }, now)).not_used), /madeUp: not a fact/, form);
    if (form !== "court_window") assert.match(String((await run({ form, facts: { state } }, { key: "", said }, now)).error), /nothing they said/, form);
    // 没说在哪个州：看州的不出；有猜的照猜的出，并说明是猜的。
    if (form !== "records_small_claims" && form !== "agency_complaint") assert.deepEqual((await run({ form, facts }, { key: "", said: "Help." }, now)).missing, ["state"], form);
  }
  const guessing = hands({ key: "", ip: "", team: true, guess: () => "Washington" }), heard = hearHands(undefined, { state: "Washington", by: "connection" });
  await heard.through((n, a) => guessing[n].use(a, "My neighbor yells."))("fill_form", { form: "protection_order", facts: { relation: "neighbor" } });
  assert.match(heard.lines({ zh: false, letter: false }).join("\n"), /You did not say which state/);
  assert.match(String((await run({ form: "court_claim", facts: { orders: ["x"] } }, { key: "", said: "I live in Washington. The HOA sued me." }, now)).error), /being sued/);

  // 各州能电子填写的表：空着的格子都在原件上，涂得上黄；补上以后没有黄的。
  const load = (file: string) => readFile(`public/forms/${file.includes("/") ? file : `ca/${file}`}`);
  for (const state of [...Object.keys(HARASSMENT_PDF), "California"]) {
    const got = await run({ form: "protection_order", facts: { relation: "neighbor", incidents: "He yelled at my kids." } }, { key: "", said: `I live in ${state}. My neighbor yelled at my kids.` }, now);
    if (got.error) { assert.match(String(got.error), /differs by state/, state); continue; }
    const forms = got.forms as CourtForm[];
    assert.ok(forms.some((f) => f.open?.length) && (got.left as string[]).includes("name"), state);
    const mail = await formAttachments(forms as never, { load } as never);
    assert.doesNotMatch(mail.note, /could not fill/, state);
    assert.match(mail.note, /marked yellow/, state);
    assert.ok(mail.attachments.filter((a: { filename: string }) => a.filename.endsWith(".pdf")).some((a: { bytes: Buffer }) => a.bytes.includes("/Highlight")), state);
    // 签名那几格从来不写。
    for (const f of forms) for (const k of Object.keys(f.values)) assert.doesNotMatch(k, /Signature - Electronic|SIGNATURE OF|Petitioners Signature/, `${state} ${k}`);
  }

  // 2026-12-28 斧头案真跑出来的写法：选项后面带解释、月份带了没说过的年份、它自己留的空。
  const axe = await run({ form: "protection_order", facts: { state: "Washington", asks: ["contact: no contact with us", "family: include my children"], incidents: ["Since March 2026 he yelled at my kids.", "He had an axe."], police: "I called them. (Report numbers to be filled in.)", told_them: "I asked him to stop." } }, { key: "", said: "I live in Washington. Since March he yelled at my kids. He had an axe. I called the police and asked him to stop." }, now);
  assert.deepEqual([axe.ticked, axe.not_used], [[], undefined]);
  assert.match(JSON.stringify(axe.forms), /Since March he yelled at my kids/);
  assert.ok((axe.left as string[]).includes("police*"));

  // 依据里的条号：这段对话里读过的才写；没读过的整格空着，不写成一串方括号。
  const adr = { form: "adr_request", facts: JSON.stringify({ state: "Florida", dispute: "They ignore me.", basis: "Fla. Stat. § 720.311(2)(a)" }) };
  const read = await run(adr, { key: "", said: "Florida", read: '{"section":"720.311(2)(a)"}' }, now), unread = await run(adr, { key: "", said: "Florida" }, now);
  assert.match(String(read.document), /as provided by: Fla\. Stat\. § 720\.311\(2\)\(a\)/);
  assert.ok((unread.left as string[]).includes("basis") && !String(unread.document).includes("[number]"));

  // 后来只补一样：以前说过的都还在。同一段对话里、隔了几回从来往里接，两种都行；换了一个对方就是另一件事。
  const said = "I live in Washington. My neighbor yelled at my kids on March 3. I am Dana Whitfield. He is Pat Doe.";
  const first = { form: "protection_order", facts: { relation: "neighbor", incidents: "On March 3 he yelled at my kids." } };
  const again = hands({ key: "", ip: "", team: true });
  await again.fill_form.use(first, said);
  const more = await again.fill_form.use({ form: "protection_order", facts: { name: "Dana Whitfield" } }, said);
  assert.deepEqual(more.left, ["protection_order.other"]);
  assert.match(JSON.stringify(more.forms), /yelled at my kids/);
  const chat: ModelMessage[] = [{ role: "assistant", content: [{ type: "tool-call", toolCallId: "1", toolName: "fill_form", input: first }] }];
  const later = await hands({ key: "", ip: "", team: true, facts: earlierFacts(chat) }).fill_form.use({ form: "protection_order", facts: { name: "Dana Whitfield", other: "Pat Doe" } }, said);
  assert.deepEqual(later.left, []);
  assert.match(JSON.stringify(later.forms), /yelled at my kids/);
  // 又出了一件事：加在以前那几件后面；改写过的那一句换成新的。
  const once = hands({ key: "", ip: "", team: true, facts: { protection_order: { state: "Washington", incidents: ["Since March 3 he yelled at my kids and told them not to play outside.", "He went into his house, came out with an axe, and threatened me."] } } });
  const next = JSON.stringify((await once.fill_form.use({ form: "protection_order", facts: { incidents: "Yesterday he came out again and yelled at my kids, after the axe threat." } }, said)).forms);
  assert.ok(["told them not to play", "came out with an axe", "Yesterday he came out again"].every((x) => next.replace(/\\n/g, " ").includes(x)), next);
  const redone = JSON.stringify((await once.fill_form.use({ form: "protection_order", facts: { incidents: "He went into his house, came out with a hammer, and threatened me." } }, said)).forms).replace(/\\n/g, " ");
  assert.ok(redone.includes("a hammer") && !redone.includes("with an axe, and") && redone.includes("told them not to play"), redone);
  const two = await run({ form: "protection_order", facts: { other: "Pat Doe" } }, { key: "", said, earlier: { other: "Lee Roe", incidents: "He yelled." } }, now);
  assert.ok((two.left as string[]).includes("incidents"));
  console.log("form-guide ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
