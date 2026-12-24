import assert from "node:assert/strict";
import { shelve } from "./shelve";

// 线上五题里的三种重复和超额（2026-12-24）。
assert.deepEqual(shelve(["photo-log", "neighbor-letter", "written-answer", "neighbor-rules"]), { shown: ["neighbor-letter", "neighbor-rules", "photo-log"], held: [] });
assert.deepEqual(shelve(["injunctive-relief", "repair", "photo-log", "written-answer", "owner-request"]), { shown: ["repair", "photo-log", "injunctive-relief"], held: [] });
assert.deepEqual(shelve(["who-handles", "third-party-note", "written-answer"]).shown, ["who-handles", "third-party-note"]);
assert.deepEqual(shelve(["written-answer", "owner-request"]).shown, ["written-answer"]);
assert.deepEqual(shelve(["fine-dispute", "violation-response", "photo-log", "idr"]), { shown: ["fine-dispute", "violation-response", "photo-log"], held: ["idr"] });
console.log("ok: shelve");
