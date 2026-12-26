import assert from "node:assert/strict";
import { cleanBrainState, talk } from "./brain";
import { FIND_POINT, findPoint, fromPoint, TELL_THEM, wholeMatter } from "./turning-point";

const post = "A board member yelled at my kids in the common area. ".repeat(5).trim();
(async () => {
  assert.ok(wholeMatter(post) && !wholeMatter("What does an HOA board do?"));
  let asked: { system: string; messages: { content: string | null }[]; tools: unknown[] } | undefined;
  const got = await findPoint(post, (async (a: typeof asked) => { asked = a; return { message: { role: "assistant", content: " Whether the board backs him. " }, usd: 0.01 }; }) as never);
  assert.deepEqual(got, { point: "Whether the board backs him.", usd: 0.01 });
  assert.ok(asked!.messages[0].content!.endsWith(FIND_POINT) && asked!.tools.length === 0);
  assert.deepEqual(await findPoint(post, (async () => { throw new Error("down"); }) as never), { point: "", usd: 0 });

  const seen: { note: string; message: string; notice?: boolean }[] = [];
  const opts = { channel: "web", bare: true, pick: async () => [], fill: async () => ({}), nearTools: async () => [], routes: async () => [], engine: (async (a: (typeof seen)[0]) => { seen.push(a); return { text: "Ask whether he speaks for the board.", usd: 0, timing: { tools: [] } }; }) as never } as never;
  const first = await talk(undefined, post, { ...(opts as object), point: got.point } as never);
  assert.equal(seen[0].message, fromPoint(post.trim(), got.point));
  assert.ok(seen[0].message.endsWith(TELL_THEM) && seen[0].notice === true);
  // 他的原话照原样留在对话里，那个点只存着，不进给他的话。
  assert.equal(first!.state.messages[0].content, post.trim());
  assert.equal(first!.state.point, got.point);
  assert.ok(!first!.text.includes(got.point));
  // 后面每一轮都记得这个方向；存回来再读也还在。
  await talk(cleanBrainState(JSON.parse(JSON.stringify(first!.state))) as never, "He came back today.", opts);
  assert.ok(seen[1].note.includes(got.point) && seen[1].message === "He came back today.");
  console.log("ok: turning-point");
})();
