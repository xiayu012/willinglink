import assert from "node:assert/strict";
import { shelve } from "./shelve";

// 线上五题里的三种重复和超额（2026-12-24）。
assert.deepEqual(shelve(["photo-log", "neighbor-letter", "written-answer", "neighbor-rules"]), { shown: ["neighbor-letter", "neighbor-rules", "photo-log"], held: [] });
assert.deepEqual(shelve(["injunctive-relief", "repair", "photo-log", "written-answer", "owner-request"]), { shown: ["repair", "photo-log", "injunctive-relief"], held: [] });
assert.deepEqual(shelve(["who-handles", "third-party-note", "written-answer"]).shown, ["who-handles", "third-party-note"]);
assert.deepEqual(shelve(["written-answer", "owner-request"]).shown, ["written-answer"]);
assert.deepEqual(shelve(["fine-dispute", "violation-response", "photo-log", "idr"]), { shown: ["fine-dispute", "violation-response", "photo-log"], held: ["idr"] });
// 已经在车里的不挪位置；更直接的后来者排在后面；办完（不在名单里）才离开；通用信被具体请求信顶掉。
assert.deepEqual(shelve(["repair", "injunctive-relief", "photo-log"], ["injunctive-relief", "photo-log"]).shown, ["injunctive-relief", "photo-log", "repair"]);
assert.deepEqual(shelve(["fine-dispute", "damage", "idr", "violation-response"], ["idr", "damage", "fine-dispute"]), { shown: ["idr", "damage", "fine-dispute"], held: ["violation-response"] });
assert.deepEqual(shelve(["violation-response", "idr", "fine-dispute"], ["idr", "damage", "fine-dispute"]).shown, ["idr", "fine-dispute", "violation-response"]);
assert.deepEqual(shelve(["repair", "written-answer", "photo-log"], ["written-answer", "photo-log"]).shown, ["photo-log", "repair"]);
console.log("ok: shelve");

// 维修信已经写好：通用的书面答复不再进车。
assert.deepEqual(shelve(["written-answer", "photo-log"], [], ["repair"]).shown, ["photo-log"]);
