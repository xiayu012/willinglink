import assert from "node:assert/strict";
import { test } from "node:test";
import { blocks } from "./answer-blocks";

test("段落、列表、出处各归各", () => {
  assert.deepEqual(blocks("Intro\nsecond line\n\n- a\n- b\n\n1. one\n   more\n[1] x.gov").map((b) => [b.kind, b.items.length]), [["p", 2], ["ul", 2], ["ol", 1], ["cite", 1]]);
});
