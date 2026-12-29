// 母体重跑：读材料、照抄哪几步、拿哪次对照、并排页。例子全是编的（仓库公开，真帖子不进来）。
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ANSWER_THEM, DOOR_ASK, ONE_POINT, SETTLE_IT, WHAT_NOW } from "../lib/fretgone/brain/own-words";
import { frozenAnswer, stepOf } from "./stand-in/run";
import { against, choose, droppedTags, freeName, gather, part, freezeFor, loadMother, page, splitLetter } from "./stand-in/mother";

const ask = (last: string, more: { role: string; content: string }[] = []) => ({ model: "m", messages: [{ role: "user", content: `earlier\n\n${last}` }, ...more] });

test("认得出是哪一步，照抄按答过几次给下一份", () => {
  assert.equal(stepOf(ask(SETTLE_IT).messages), "settle");
  assert.equal(stepOf(ask(ANSWER_THEM).messages), "tell");
  assert.equal(stepOf(ask("something else").messages), "");
  const frozen = { settle: [{ content: "", tool_calls: [{ name: "read_law", arguments: {} }] }, { content: "answer" }] };
  assert.equal(frozenAnswer(frozen, ask(SETTLE_IT))?.tool_calls?.[0].name, "read_law");
  assert.equal(frozenAnswer(frozen, ask(SETTLE_IT, [{ role: "assistant", content: "" }, { role: "tool", content: "law" }]))?.content, "answer");
  assert.equal(frozenAnswer(frozen, ask(WHAT_NOW)), undefined);
  assert.equal(frozenAnswer(undefined, ask(SETTLE_IT)), undefined);
  assert.match(String(frozenAnswer(frozen, ask(DOOR_ASK))?.content), /"ours":true/);
  assert.equal(stepOf(ask(ONE_POINT).messages), "point");
});

test("读材料文件夹：放弃的改法不拿来对照，照抄先用固定的那份", () => {
  const dir = mkdtempSync(join(tmpdir(), "mother-"));
  try {
    const turn = (reply: string) => ({ said: "My fence.", reply });
    writeFileSync(join(dir, "posts.json"), JSON.stringify({ aaa111: { region: "TX", says: ["My fence."] }, bbb222: { says: ["My roof.", "Any news?"] } }));
    writeFileSync(join(dir, "runs.json"), JSON.stringify({
      aaa111: [{ tag: "v1-fence1", at: "2026-01-01 10:00 PT", turns: [turn("old")] }, { tag: "zz-fence2", at: "2026-01-02 10:00 PT", turns: [turn("dropped")] }],
      bbb222: [{ tag: "v1-roof", at: "2026-01-01 10:00 PT", turns: [{ said: "My roof.", steps: { point: "P", settle: "S" }, calls: [{ name: "read_law", arguments: { state: "TX" } }] }] }],
    }));
    writeFileSync(join(dir, "tags.md"), "| 标签 | 版本 |\n|---|---|\n| zz | 已放弃：试过的改法 |\n");
    mkdirSync(join(dir, "frozen-first-two-steps"));
    writeFileSync(join(dir, "frozen-first-two-steps", "freeze-fence-2.json"), JSON.stringify({ point: [{ content: "fixed" }], settle: [{ content: "s" }] }));
    mkdirSync(join(dir, "runs"));
    writeFileSync(join(dir, "runs", "new.json"), JSON.stringify({ post: "bbb222", tag: "v2", at: "2026-01-03 10:00 PT", turns: [turn("newest")] }));
    writeFileSync(join(dir, "runs", "README.md"), "not a record");
    const mother = loadMother(dir);
    assert.deepEqual(mother.dropped, ["zz"]);
    assert.equal(against(mother, "aaa111", 1)?.tag, "v1-fence1");
    assert.equal(against(mother, "aaa111", 1, "zz")?.tag, "zz-fence2");
    assert.equal(against(mother, "bbb222", 1)?.tag, "v2");
    assert.equal(freezeFor(mother, "aaa111", "decide").frozen?.point[0].content, "fixed");
    // 只留了字的记录：查答案那步带上当时叫过的那样查法条的。
    const got = freezeFor(mother, "bbb222", "decide").frozen;
    assert.equal(got?.settle[0].tool_calls?.[0].name, "read_law");
    assert.equal(got?.settle[1].content, "S");
    assert.deepEqual(freezeFor(mother, "bbb222", "tell").missing, ["decide", "do"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("放弃的标签从说明里认；信从回话里分出来；页面不带活的标记", () => {
  assert.deepEqual(droppedTags("qq、rr 是老板已经叫停撤回的改法，留着当记录。"), ["qq", "rr"]);
  assert.deepEqual(splitLetter("Do this.\n\nSubject: Fence\n\nDear board"), ["Do this.", "Subject: Fence\n\nDear board"]);
  const html = page("t", [{ id: "aaa111", now: { tag: "t", at: "now", turns: [{ said: "<script>x</script>", reply: "hi", calls: [{ name: "read_law" }], seconds: 3 }] } }]);
  assert.ok(!html.includes("<script>") && html.includes("read_law") && html.includes("3 秒") && html.includes("没有记录"));
});

test("按用途挑、摊匀分份、同一标签并页", () => {
  const dir = mkdtempSync(join(tmpdir(), "mother-"));
  try {
    const posts = Object.fromEntries(["aaa111", "bbb222", "ccc333", "ddd444", "eee555"].map((id, i) => [id, { says: Array(i < 2 ? 4 : 1).fill("x") }]));
    const rec = (tag: string, at: string, post?: string) => ({ tag, at, post, turns: [{ said: "x", reply: tag }] });
    writeFileSync(join(dir, "posts.json"), JSON.stringify(posts));
    writeFileSync(join(dir, "groups.json"), JSON.stringify({ fences: { use: ["aaa111", "ccc333"], not: ["ddd444", "aaa111"] } }));
    writeFileSync(join(dir, "runs.json"), JSON.stringify({ aaa111: [rec("old1", "2026-01-01"), rec("old2", "2026-01-02")] }));
    mkdirSync(join(dir, "runs"));
    writeFileSync(join(dir, "runs", "a.json"), JSON.stringify(rec("base#1", "2026-01-03", "aaa111")));
    writeFileSync(join(dir, "runs", "b.json"), JSON.stringify(rec("base#2", "2026-01-03", "aaa111")));
    writeFileSync(join(dir, "runs", "half.json"), '{"post":"aaa');
    const mother = loadMother(dir);
    const got = choose(mother, undefined, "fences");
    assert.deepEqual([got.ids, [...got.unused]], [["aaa111", "ccc333", "ddd444"], ["ddd444"]]);
    assert.throws(() => choose(mother, undefined, "roofs"), /fences/);
    const shares = [1, 2, 3].map((k) => part(mother, Object.keys(posts), `${k}/3`));
    assert.deepEqual(shares.flat().sort(), Object.keys(posts));
    // 两个四回合的不挤在一份里。
    assert.deepEqual(shares.map((s) => s.reduce((n, id) => n + posts[id].says.length, 0)), [4, 4, 3]);
    assert.throws(() => part(mother, ["aaa111"], "4/3"));
    const rows = gather(mother, "base", Object.keys(posts));
    assert.deepEqual(rows.map((r) => [r.id, r.before?.tag, r.now.tag]), [["aaa111#1", "old2", "base#1"], ["aaa111#2", "old2", "base#2"]]);
    assert.equal(gather(mother, "base", ["aaa111"], "old1")[0].before?.tag, "old1");
    assert.equal(freezeFor(mother, "aaa111", "settle").missing?.[0], "point");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("分份按最近一次的秒数，先跑完的写了记录也不变样；网页撞名加编号", () => {
  const dir = mkdtempSync(join(tmpdir(), "mother-"));
  try {
    const ids = ["aaa111", "bbb222", "ccc333", "ddd444"];
    const run = (tag: string, seconds: number) => ({ tag, at: "2026-01-01 10:00 PT", turns: [{ said: "x", seconds }] });
    writeFileSync(join(dir, "posts.json"), JSON.stringify(Object.fromEntries(ids.map((id) => [id, { says: ["x"] }]))));
    writeFileSync(join(dir, "runs.json"), JSON.stringify({ aaa111: [run("old", 5), run("old2", 900)], bbb222: [run("old", 300)], ccc333: [run("old", 300)] }));
    // ddd444 没记录：照平均每回合 500 秒估。900 一份；500、300 一份，800 还比 900 轻，最后的 300 也给它。
    const before = [1, 2].map((k) => part(loadMother(dir), ids, `${k}/2`, Infinity, "now", undefined, dir));
    assert.deepEqual(before, [["aaa111"], ["ddd444", "bbb222", "ccc333"]]);
    mkdirSync(join(dir, "runs"));
    // 这次标签自己的记录不算；别的标签中途写进来的，靠存下的分法挡住。
    writeFileSync(join(dir, "runs", "a.json"), JSON.stringify({ post: "aaa111", ...run("now#1", 1), at: "2026-01-02 10:00 PT" }));
    writeFileSync(join(dir, "runs", "b.json"), JSON.stringify({ post: "bbb222", ...run("other", 5000), at: "2026-01-02 10:00 PT" }));
    assert.deepEqual([1, 2].map((k) => part(loadMother(dir), ids, `${k}/2`, Infinity, "now", undefined, dir)), before);
    assert.deepEqual([freeName(dir, "page"), freeName(dir, "page")], ["page", "page-2"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
