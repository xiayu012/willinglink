import assert from "node:assert/strict";
import { fillFormTool, run } from "./fill-form";
import { type Fact, FORM_NAMES, type FormName, guideOf, namesOf } from "./form-guide";

const now = new Date("2026-12-27T18:00:00Z");
const said = "I am Priya Raman, 12 Alder Court, Fernhill Community Association, Alameda County, California.";
const call = (form: string, facts?: Record<string, unknown>, s = said) => run({ form, ...(facts ? { facts } : {}) }, { key: "", said: s }, now);

// 原来说明里给每张表列的事实，一个都不能认不得（reasons 改叫 board_reasons）。
const TOW = "state when where company amount whose name home phone noSign noNotice noAuth nobodyThere notReleased";
const OLD: Record<FormName, string> = {
  protection_order: "state name other relation incidents asks",
  records_small_claims: "name hoaName records first_request_on final_request_on final_due",
  urgent_stop: "state act facts next harm asked board_reasons proof witnesses place hoaName name home",
  binding_order: "state hoaName issues fix name home tried discovered",
  injunctive_relief: "state hoaName orders name home tried",
  tow_report: TOW, tow_card_dispute: TOW, tow_court: TOW, tow_letter: TOW,
  court_window: "state county kind",
  agency_complaint: "level office website state happened asked tried evidence place against hoaName name home email phone",
  small_claims: "state county name home other otherAddress amount why when asked events proof",
  court_claim: "state county name home other events orders amount basis asked proof",
  adr_request: "state name home other dispute want basis",
  meeting_order: "state county name home other delivered signed homes items events",
};
/** 跟着各张表走的规矩。 */
const RULES: [FormName, RegExp][] = [
  ["urgent_stop", /only what the board said, never their own aim[\s\S]*do not also call court_window[\s\S]*statement_state/],
  ["protection_order", /statement_state/],
  ["tow_letter", /to true only if they said it/],
  ["binding_order", /arrays, one item each[\s\S]*ask for any you lack/],
];

(async () => {
  assert.equal(FORM_NAMES.length, 15);
  const { description, parameters } = fillFormTool.function;
  assert.deepEqual(parameters.required, ["form"]);
  assert.match(description, /never for answering a lawsuit against them/);
  for (const form of FORM_NAMES) {
    assert.ok(parameters.properties.form.description.includes(`${form}: `), form);
    for (const k of OLD[form].split(" ")) assert.ok(namesOf(form).includes(k), `${form} ${k}`);
    // 只点表名：回这张表自己要的事实和规矩，什么都没填。
    for (const got of [await call(form), await call(form, {})]) {
      assert.deepEqual([got.sent, got.filled, got.forms, got.document, got.court], [false, undefined, undefined, undefined, undefined], form);
      const missing = got.missing as string[], fields = got.fields as Fact[];
      for (const k of guideOf(form).needs) assert.ok(missing.includes(k), `${form} ${k}`);
      for (const k of missing) assert.ok(fields.some((f) => f.key === k), `${form} ${k}`);
      for (const f of fields) assert.ok(namesOf(form).includes(f.key), `${form} ${f.key}`);
      assert.equal(got.rules, guideOf(form).rules, form);
    }
    // 猜的名字：一格都不填。
    const odd = await call(form, { state: "California", name: "Priya Raman", madeUp: "x" });
    assert.match(String(odd.error), /nothing was filled.*madeUp/, form);
    assert.ok((odd.fields as Fact[]).length && !odd.document && !odd.forms, form);
  }
  for (const [form, rule] of RULES) assert.match(String((await call(form)).rules), rule, form);

  // 事实一次给齐的，当场就出，不绕一趟。
  const me = { state: "California", name: "Priya Raman" };
  const stop = await call("urgent_stop", { ...me, act: "cut 42 trees", facts: "The board cut trees.", board_reasons: "The board says the trees are old." }, `${said} The board cuts 42 trees Monday.`);
  assert.match(String(stop.document), /the trees are old/);
  assert.ok(!(stop.not_filled as Fact[]).some((f) => f.key === "board_reasons" || f.key === "reasons"));
  assert.match(String((await call("urgent_stop", { ...me, act: "cut trees", facts: "It cut trees.", reasons: "I like trees." })).error), /no fact named reasons/);
  assert.match(String((await call("urgent_stop", { ...me, act: "cut trees", facts: "It cut trees.", board_reasons: "It cost $99999." })).error), /^board_reasons has/);
  const adr = await call("adr_request", { ...me, other: "Fernhill Community Association", dispute: "They did not fix the fence.", want: "Fix the fence." });
  assert.match(String(adr.document), /Request for Resolution/);
  const court = await call("court_claim", { ...me, other: "Fernhill Community Association", events: ["The fence fell."], orders: ["Fix the fence."], asked: "in writing" });
  assert.match(String(court.document), /Fix the fence/);
  const office = await call("agency_complaint", { level: "hud", happened: "They refused my ramp.", asked: "Look into it.", name: "Priya Raman" });
  assert.match(String(office.document), /refused my ramp/);
  assert.deepEqual((await call("agency_complaint", { level: "state", happened: "x", asked: "y", name: "Priya Raman" })).missing, ["state"]);
  console.log("form-guide ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
