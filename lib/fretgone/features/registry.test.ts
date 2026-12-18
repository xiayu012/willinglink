import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { FEATURES } from "@/lib/fretgone/open/assistant";
import { formById } from "@/lib/fretgone/open/form-chat";
import { MANIFESTS } from "./defs";
import { catalog, toForm } from "./registry";

// 说明书的规矩由这里把关：加功能的人只要让这个测试过，导购、聊天、首页、埋点就都接上了。
const dir = path.join(__dirname, "defs");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts");

// 1) 文件夹里每个说明书都登记了（漏了 defs/index.ts 那一行就在这里报错），一个文件一个功能，文件名就是编号
assert.deepEqual(MANIFESTS.map((m) => `${m.id}.ts`).sort(), [...files].sort(), "every file in defs/ must be listed in defs/index.ts, named <id>.ts");

const ids = new Set<string>();
for (const m of MANIFESTS) {
  // 2) 编号：小写字母和连字符，不重复
  assert.match(m.id, /^[a-z][a-z-]{2,40}$/, m.id);
  assert.ok(!ids.has(m.id), `duplicate id ${m.id}`);
  ids.add(m.id);
  // 3) 给人和给 AI 看的文字都要有内容
  assert.ok(m.title.length >= 8 && m.what.length >= 40 && m.card.button.length >= 3 && m.steps.length >= 1 && m.recipient.length >= 3, `${m.id}: title, what, card, steps and recipient are required`);
  assert.ok(["money", "repairs", "board", "approvals"].includes(m.card.group), `${m.id}: unknown card group`);
  const keys = new Set<string>();
  for (const f of m.fields) {
    assert.match(f.key, /^[a-zA-Z][a-zA-Z0-9]{1,30}$/, `${m.id}.${f.key}`);
    assert.ok(!keys.has(f.key) && f.key !== "to", `${m.id}: duplicate or reserved key ${f.key}`);
    keys.add(f.key);
    assert.ok(f.label.length >= 3 && f.about.length >= 5, `${m.id}.${f.key}: label and about are required`);
    // 必填的必须写好怎么问用户
    if (f.required) assert.ok(f.ask && /[?？]$/.test(f.ask), `${m.id}.${f.key}: a required field needs a question to ask`);
    if (f.kind === "choice" || f.kind === "choices") assert.ok(f.options.length >= 2, `${m.id}.${f.key}: options`);
  }
  // 4) 什么都没填也写得出一封信，信里不留方括号和 undefined
  const empty = m.letter({});
  assert.ok(empty.length > 80 && !/[\[\]]|undefined|null/.test(empty), `${m.id}: letter with nothing filled in`);
  // 5) 自动接上了：功能清单里有它、聊天和导购的栏位表里有它、收件人邮箱那一栏自动带上
  assert.ok(FEATURES.some((f) => f.id === m.id && f.href === `/#${m.id}-preview`), `${m.id}: not in the catalog`);
  const form = formById(m.id);
  assert.ok(form && form.fields.some((f) => f.key === "to"), `${m.id}: no form`);
  assert.deepEqual(toForm(m).fields.filter((f) => f.required).map((f) => f.key), m.fields.filter((f) => f.required).map((f) => f.key));
}
// 6) 功能清单里没有重复的编号（老清单和说明书之间也不能撞）
assert.equal(new Set(FEATURES.map((f) => f.id)).size, FEATURES.length, "duplicate feature id between the hand list and the manifests");
assert.equal(catalog().length, MANIFESTS.length);
console.log(`feature manifests ok: ${MANIFESTS.length}`);
