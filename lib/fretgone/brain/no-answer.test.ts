import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { talk } from "./brain";
import { needsChase } from "./no-answer";
import { has, seen } from "./signs-fake";

assert.ok(needsChase(has("no_reply"), "I sent the HOA board an email and never heard back."));
assert.equal(needsChase(has("no_reply"), "I emailed my landlord and got no response. I'm a tenant in a condo."), null);
assert.equal(needsChase(has(), "My HOA ignored the loud neighbor."), null);

for (const id of ["idr", "adr", "written-answer", "records", "repair", "board-conduct", "authority-request"]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);

async function run() {
  const turn = async (said: string, picked: string[]) =>
    (await talk(undefined, said, { signs: seen("no_reply"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: picked, ok: true, usd: 0, top: "" }) }))!;
  const ca = await turn("I emailed my California HOA board about the gate a month ago and no response.", ["change-request"]);
  assert.deepEqual(ca.offers?.map((o) => o.id).slice(0, 2), ["change-request", "idr"]);
  assert.ok(ca.steps.includes("fork:they-did-not-answer"));
  assert.ok((await turn("I emailed my Ohio HOA board a month ago and no response.", [])).offers?.some((o) => o.id === "written-answer"));
  assert.ok(!(await turn("I emailed the HOA board and no response.", ["records"])).steps.some((s) => s === "fork:they-did-not-answer"));
  const title = ALL_FEATURES.find((f) => f.id === "idr")!.title;
  const pressed = (await talk(ca.state, `Yes, please: ${title}`, { signs: seen("no_reply"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: [], ok: true, usd: 0, top: "" }) }))!;
  assert.ok(pressed.steps.includes("forkstart:they-did-not-answer"));
  console.log("no-answer ok");
}
run();
