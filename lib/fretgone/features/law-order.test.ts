import assert from "node:assert/strict";
import { theirKindFirst } from "./home-kind";

const law = ["https://x/chapter-718.3", "https://x/chapter-720.303", "https://x/civil-rights", "https://x/condominium-act"].map((url) => ({ url }));
const order = (said: string) => theirKindFirst(law, said).map((p) => p.url.slice(10));
// 独栋：公寓法挪到最后、不删，别的原来的先后不动。公寓反过来。认不出就原样。
assert.deepEqual(order("I own a single-family home in Florida."), ["chapter-720.303", "civil-rights", "chapter-718.3", "condominium-act"]);
assert.deepEqual(order("My condo board."), ["chapter-718.3", "civil-rights", "condominium-act", "chapter-720.303"]);
assert.deepEqual(order("My association."), law.map((p) => p.url.slice(10)));
console.log("ok: law order");
