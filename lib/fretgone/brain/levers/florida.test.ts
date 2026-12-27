import assert from "node:assert/strict";
import { LEVERS } from "./find";
import { FLORIDA } from "./florida";
import rowsA from "./rows/a";
import rowsB from "./rows/b";
import rowsC from "./rows/c";
import sweeps from "./rows/sweeps";

const raw = new Map([...rowsA, ...rowsB, ...rowsC, ...sweeps].map((l) => [l.id, l]));
for (const id of Object.keys(FLORIDA)) {
  const l = raw.get(id);
  assert.ok(l && l.holds !== "anywhere" && l.holds.Florida, `florida.ts 里的 ${id} 在 rows 里没有佛州这一项`);
}
for (const l of LEVERS) {
  const at = l.holds === "anywhere" ? undefined : l.holds.Florida;
  assert.equal(Boolean(at?.read), Boolean(at && FLORIDA[l.id]), `${l.id}：佛州 read 只认 florida.ts`);
  if (at?.read) assert.ok(at.cite && /^https?:/.test(at.url), `${l.id}：读过的要有条号和网址`);
}
console.log("florida ok");
