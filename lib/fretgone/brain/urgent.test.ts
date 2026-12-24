import assert from "node:assert/strict";
import { urgentHandoff } from "./urgent";

const turn = (...signs: "repair_now"[]): Parameters<typeof urgentHandoff>[0] => ({ drafts: [], steps: [], state: { messages: [], drafts: [], shown: ["records", "repair"], signs } });
const got = urgentHandoff(turn("repair_now"));
assert.deepEqual([got.urgent, got.reply.offers?.map((o) => o.id), got.reply.state.shown], [true, ["repair", "emergency", "records"], ["repair", "emergency", "records"]]);
const none = urgentHandoff(turn());
assert.deepEqual([none.urgent, none.reply.offers], [false, undefined]);
console.log("ok: urgent");
process.exit(0);
