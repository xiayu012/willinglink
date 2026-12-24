// npx tsx app/owner-survey/zh.test.ts
import assert from "node:assert/strict";
import fs from "node:fs";
import { PER, STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import { withLang, ZH } from "./zh";

// 发起页上每一句走 t(...) 的话、服务器退回来的话、几步说明和费用周期，都得有中文。
const src = ["page.tsx", "start-form.tsx", "content-fields.tsx"].map((f) => fs.readFileSync(`app/owner-survey/${f}`, "utf8")).join("\n");
const used = [...src.matchAll(/(?<![\w.])t\(([^()]*?(?:\([^()]*\)[^()]*?)*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]*[A-Za-z]{3}[^"]*)"/g)].map((x) => x[1])).filter((x) => x !== "owner");
assert.ok(used.length > 40, String(used.length));
assert.deepEqual([...used, ...STEPS.flatMap((s) => [s.title, s.text]), ...(Object.values(PER) as string[])].filter((x) => !ZH[x]), []);
assert.equal(withLang("/owner-survey?key=a", true), "/owner-survey?key=a&lang=zh");
assert.equal(withLang("/owner-survey", true), "/owner-survey?lang=zh");
assert.equal(withLang("/owner-survey", false), "/owner-survey");
assert.equal(withLang("/set-dues", true), "/set-dues");
console.log("ok: owner-survey zh");
