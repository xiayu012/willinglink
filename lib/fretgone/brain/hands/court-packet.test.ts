import assert from "node:assert/strict";
import { isPacket, PACKET_FORMS, type Lookup, type PacketForm } from "./court-packet";
import { run } from "./fill-form";
import { isForm } from "./form-guide";

const now = new Date("2026-12-27T18:00:00Z");
const looked: unknown[] = [];
const lookup: Lookup = async (ask) => (looked.push(ask), { title: `Filing in ${ask.place}, ${ask.state}`, rows: [] });
const clean = (d: unknown) => {
  assert.equal(typeof d, "string");
  assert.doesNotMatch(String(d), /FretGone|fretgone|this reference|Reply to this email|\[|homepage|undefined/);
};

(async () => {
  const said = "I am Priya Raman, 12 Alder Court, Fernhill Community Association, Alameda County, California. The board cuts 42 trees Monday.";
  const call = (form: PacketForm, facts: Record<string, unknown>, s = said) => run({ form, facts }, { key: "", said: s, ip: "1.2.3.4" }, now, { lookup });
  const left = async (form: PacketForm, facts: Record<string, unknown>, s = said) => (await call(form, facts, s)).left;
  const me = { state: "California", hoaName: "Fernhill Community Association", name: "Priya Raman", home: "12 Alder Court" };

  assert.ok(isPacket("tow_court") && !isPacket("protection_order"));
  for (const f of PACKET_FORMS) assert.ok(isForm(f), f);

  // 一样事实都没有的不出；州不是他说的不出；别人的名字不写，那一处空着。
  assert.match(String((await call("urgent_stop", {})).error), /nothing they said/);
  assert.match(String((await call("urgent_stop", { ...me, state: "Oregon", act: "x", facts: "y" })).error), /not Oregon/);
  const jane = await call("urgent_stop", { ...me, name: "Jane Doe", act: "cut trees", facts: "I saw it." });
  assert.match(JSON.stringify(jane.not_used), /name: they never typed this/);
  assert.ok((jane.left as string[]).includes("name") && !String(jane.document).includes("Jane Doe"));
  assert.match(String(jane.document), /Signature: _+\nName: \[your name\]/);
  assert.match(String((await call("urgent_stop", { ...me, act: "shut off my water", facts: "I saw it." })).error), /own urgent court rules/);

  const urgent = await call("urgent_stop", { ...me, act: "cut 42 trees", facts: "The board cut trees.", place: "Alameda" });
  assert.match(String(urgent.document), /PART 2\. MY STATEMENT OF FACTS/);
  assert.equal(urgent.filed_by_us, false);
  assert.deepEqual(looked, [{ state: "California", place: "Alameda County", kind: "urgent-stop" }]);
  assert.ok((urgent.court as { title: string }).title);

  const bind = await call("binding_order", { ...me, issues: ["It refused to show the records."], fix: "Show the records." });
  clean(bind.document);
  assert.match(String(bind.document), /Fernhill/);
  assert.deepEqual(await left("binding_order", { state: "California", name: "Priya Raman" }), ["hoaName", "issues", "fix", "home"]);
  assert.match(String((await call("binding_order", { ...me, state: "Alaska", issues: ["a"] }, said.replace("California", "Alaska"))).error), /no state agency in Alaska/);

  // 每个州走哪一条分支都不能漏出邮件里的话。
  for (const state of ["Arizona", "Nevada", "California", "Florida", "Alaska", "Virginia"]) {
    const s = `${said.replace("California", state)}`;
    for (const form of ["binding_order", "injunctive_relief"] as const) {
      const got = await call(form, { ...me, state, issues: ["a"], orders: ["Fix the drain."], fix: "Fix it." }, s);
      if (state === "Alaska" && form === "binding_order") continue;
      clean(got.document);
      // 夹在里头、写死 30 天的那封信不在了；加州等 30 天那一步是法条，照留。
      if (form === "injunctive_relief") { assert.doesNotMatch(String(got.document), /To the Board of Directors|answer in writing within 30 days/, state); assert.match(String(got.document), state === "California" ? /§5935[\s\S]*Wait 30 days/ : /Send the board your written demand/, state); assert.match(String(got.board_letter), /write_letter/); }
    }
  }

  const tow = { state: "California", when: "July 12", name: "Priya Raman", home: "12 Alder Court", phone: "555-010-2000", hoaName: me.hoaName, where: "the visitor lot", company: "Northline Towing", amount: "$285", noSign: true };
  const towSaid = `${said} Northline Towing towed my car July 12 and I paid $285. No sign. 555-010-2000.`;
  for (const form of ["tow_report", "tow_card_dispute", "tow_court"] as const) { const { document } = await call(form, tow, towSaid); clean(document); assert.doesNotMatch(String(document), /photos of every entrance|photos of the entrances/, form); }
  assert.match(String((await call("tow_court", tow, towSaid)).document), /22658/);
  assert.deepEqual(await left("tow_card_dispute", { state: "California", where: "the lot" }, towSaid), ["tow_card_dispute.when", "company", "amount", "name", "home"]);

  assert.deepEqual(await left("court_window", {}), ["county"]);
  assert.match(JSON.stringify(await call("court_window", { state: "California", county: "Marin" })), /county: they never typed this/);
  const down = await run({ form: "court_window", facts: { state: "California", county: "Alameda" } }, { key: "", said }, now, { lookup: async () => null });
  assert.match(JSON.stringify(down.court), /could not look up/);
  console.log("court-packet ok");
})();

// 以前收到的签名：只算签过这一句的。
(async () => {
  const said = "I am Priya Raman, 12 Alder Court, Fernhill Community Association, California.";
  const record = { ref: "r1", text: "We ask the board to repair the drainage behind Alder Court.\nThank you.", lines: ["We ask the board to repair the drainage behind Alder Court.", "Thank you."], signed: [{ name: "Ann Lee", home: "Unit 4" }, { name: "Bo Cruz", home: "" }], homes: 2 };
  const asked: string[] = [];
  const signatures = async (key: string) => (asked.push(key), [record]);
  const facts = { state: "California", hoaName: "Fernhill Community Association", name: "Priya Raman" };
  const call = (orders: string[]) => run({ form: "injunctive_relief", facts: { ...facts, orders } }, { said, key: "web:v1" }, now, { signatures });

  const hit = await call(["Repair the drainage behind Alder Court"]);
  assert.match(String(hit.document), /2 homes signed the text below\. It includes item 1 above\./);
  assert.match(String(hit.document), /Signed: Ann Lee \(Unit 4\); Bo Cruz/);
  assert.doesNotMatch(String(hit.document), /asked the board for this/);
  assert.equal(hit.other_signatures, undefined);
  assert.deepEqual(asked, ["web:v1"]);

  const other = await call(["Hold the annual election."]);
  assert.doesNotMatch(String(other.document), /Ann Lee|SIGNATURES/);
  assert.equal((other.other_signatures as unknown[]).length, 1);
  assert.doesNotMatch(JSON.stringify(other.other_signatures), /Ann Lee/);

  const down = await run({ form: "injunctive_relief", facts: { ...facts, orders: ["Fix the gate."] } }, { said, key: "web:v1" }, now, { signatures: async () => { throw new Error("db down"); } });
  assert.match(String(down.document), /Fix the gate/);
  console.log("court-packet signatures ok");
})();
