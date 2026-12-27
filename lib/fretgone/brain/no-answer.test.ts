import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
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
console.log("no-answer ok");
