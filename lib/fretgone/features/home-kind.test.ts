import assert from "node:assert/strict";
import { openMeetingsLetter } from "@/workers/gmail/open-meetings.mjs";
import { homeKind, onlyTheirKind } from "./home-kind";

assert.equal(homeKind("We are a single family HOA in North Carolina"), "hoa");
assert.equal(homeKind("my condo board"), "condo");
assert.equal(homeKind("our board"), "");
const body = openMeetingsLetter({ state: "North Carolina", problems: ["closed"] });
assert.match(body, /Chapter 47F[\s\S]*Chapter 47C/);
assert.doesNotMatch(onlyTheirKind(body, "hoa"), /47C|condominium/i);
assert.doesNotMatch(onlyTheirKind(body, "condo"), /47F|If instead/);
assert.match(onlyTheirKind(body, "condo"), /Please send me/);
assert.equal(onlyTheirKind(body, ""), body);
console.log("home kind ok");
