// 听写写进输入框：原有的字一个不丢。跑：npx tsx app/use-mic.test.ts
import assert from "node:assert/strict";
import { dictate } from "./use-mic";

const at = (v: string, heard: string, start = v.length, end = start) => dictate(v, start, end, heard).text;
assert.equal(at("Pasted notice.", "what do I do"), "Pasted notice. what do I do");
assert.equal(at("", " hello "), "hello");
assert.equal(at("a\n", "b"), "a\nb");
assert.equal(at("Dear board, thanks", "please fix it", 11), "Dear board, please fix it thanks");
assert.equal(at("fix the roof now", "pipe", 8, 12), "fix the pipe now");
assert.equal(at("通知如下。", "我该怎么办"), "通知如下。我该怎么办");
assert.equal(at("kept", "   "), "kept");
assert.equal(dictate("ab cd", 2, 2, "xy").cursor, 5);
console.log("use-mic: ok");
