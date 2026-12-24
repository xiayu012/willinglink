import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { talk } from "./brain";
import { needsChase } from "./no-answer";

for (const said of [
  "I sent the HOA board an email three weeks ago about the fence and never heard back.",
  "We submitted our request to the association in May. No response.",
  "My certified letter to the management company has been ignored for a month.",
  "我给协会发了两封信，一直没有回复。",
]) assert.ok(needsChase(said), said);

for (const said of [
  "My HOA ignored the loud neighbor.",
  "I sent the HOA an email and they replied the same day.",
  "Should I email the board? They never answer anyone.",
  "I emailed my landlord and got no response. I'm a tenant in a condo.",
  "I wrote to the city and got no response.",
]) assert.equal(needsChase(said), null, said);

for (const id of ["idr", "adr", "written-answer", "records", "repair", "board-conduct", "authority-request"]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);

async function run() {
  const turn = async (said: string, picked: string[]) =>
    (await talk(undefined, said, { call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: picked, ok: true, usd: 0, top: "" }) }))!;
  const ca = await turn("I emailed my California HOA board about the gate a month ago and no response.", ["change-request"]);
  assert.deepEqual(ca.offers?.map((o) => o.id).slice(0, 2), ["change-request", "idr"]);
  assert.ok(ca.steps.includes("fork:they-did-not-answer"));
  assert.ok((await turn("I emailed my Ohio HOA board a month ago and no response.", [])).offers?.some((o) => o.id === "written-answer"));
  assert.ok(!(await turn("I emailed the HOA board and no response.", ["records"])).steps.some((s) => s === "fork:they-did-not-answer"));
  const title = ALL_FEATURES.find((f) => f.id === "idr")!.title;
  const pressed = (await talk(ca.state, `Yes, please: ${title}`, { call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: [], ok: true, usd: 0, top: "" }) }))!;
  assert.ok(pressed.steps.includes("forkstart:they-did-not-answer"));
  console.log("no-answer ok");
}
run();
