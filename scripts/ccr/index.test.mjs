import assert from "node:assert/strict";
import { chunk } from "./index.mjs";
const parts = chunk(Array.from({ length: 300 }, (_, i) => `Section ${i}. No owner shall park a vehicle on the common area.`).join("\n"));
assert.ok(parts.length > 8 && parts.every((p) => p.length > 200 && p.length <= 2600));
assert.ok(parts.join("\n").includes("Section 0.") && parts.join("\n").includes("Section 299."));
assert.ok(chunk("x".repeat(9000)).every((p) => p.length <= 2600));
assert.deepEqual(chunk("short"), []);
console.log("ccr index tests passed");
