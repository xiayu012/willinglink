import assert from "node:assert/strict";
import { split } from "./law-fill.mjs";

const body = `§ 3604. Discrimination in housing\n${Array.from({ length: 30 }, (_, i) => `(${i + 1}) ${"It shall be unlawful to refuse. ".repeat(5)}`).join("\n")}\n${Array.from({ length: 100 }, (_, i) => `One very long line about dwelling ${i};`).join(" ")}`;
const got = split({ state: "US", heads: "3604", body });
assert.ok(got.length > 3 && got.every((p) => p.text.length < 1600));
assert.ok(got[0].text.startsWith("§ 3604. Discrimination") && got.slice(1).every((p) => p.text.startsWith("[§ 3604, continued]\n")));
const flat = (s) => s.replace(/\s+/g, "");
assert.equal(flat(got.map((p) => p.text.replace("[§ 3604, continued]\n", "")).join("")), flat(body), "一个字不丢");
assert.equal(new Set(got.map((p) => p.id)).size, got.length);
console.log("law-fill ok");
