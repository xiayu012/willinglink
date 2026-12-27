import assert from "node:assert/strict";
import { LEVERS } from "./find";
import rowsA from "./rows/a";
import rowsB from "./rows/b";
import rowsC from "./rows/c";
import sweeps from "./rows/sweeps";
import { STATE_READS } from "./states";

const raw = new Map([...rowsA, ...rowsB, ...rowsC, ...sweeps].map((l) => [l.id, l]));
for (const { state, table } of STATE_READS) {
  if (!Object.keys(table).length) continue;
  for (const id of Object.keys(table)) {
    const l = raw.get(id);
    assert.ok(l && l.holds !== "anywhere" && l.holds[state], `${state} 的表里有 ${id}，rows 里没有这个州这一项`);
  }
  for (const l of LEVERS) {
    const at = l.holds === "anywhere" ? undefined : l.holds[state];
    assert.equal(Boolean(at?.read), Boolean(at && table[l.id]), `${l.id}：${state} 的 read 只认州文件`);
    if (at?.read) assert.ok(at.cite && /^https?:/.test(at.url), `${l.id}：读过的要有条号和网址`);
  }
}
console.log("states ok");
