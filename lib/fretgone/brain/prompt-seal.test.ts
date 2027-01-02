// jimmy 2026-12-29：改提示词，不管加字还是减字，都把斧头案五步跑满看一遍；更差就撤回，更好才留。
// 好坏由人（或 Claude）读回话判断，这里只管一件事：提示词变了、斧头案没跑过，就过不了。
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { DESK_TOOLS } from "./desk";
import * as W from "./own-words";
import { THINGS, type Thing } from "./things";

/** 跑过斧头案、看过比以前好，才把新指纹写在这里，verdict 写一句好在哪。 */
const SEAL = { print: "a68a3c9a9e1f34a1", axe: "2027-01-01", verdict: "删了头一回跟他说那一步末尾的问句。斧头帖和亚利桑那漏水帖各跑一次、前四步照抄：漏水帖回话短了（298→232 词）；斧头帖先叫他带录像当面报案，多问了日期，少了“别删回骂那句”“申请不收费”几条提醒，末尾仍交代一次递交和发信。没见更差；旧版这两次也没出现他嫌的整段复述信，不能算证明治好了。2027-01-02：offer_feature 说明里的 this person's cart 改成 under this person's answer（这件工具不在指纹里）。斧头帖从头跑了一次五步：网页聊天这条路不带这件工具，量不到它的作用；回话比上一次短、少起了给业委会的信，只能算两次跑的随机差别。同日又从头跑了一次（只跑头一回合）：仍然没起给业委会的信，于是把这处改词和跟着加的认法一起撤回，说明又是 this person's cart。" };

test("提示词变了，要先跑斧头案", () => {
  const page = (t: Thing): unknown => [t.id, t.line, t.page, (t.inside ?? []).map(page)];
  const words = [W.WHOLE_MATTER, W.GOAL, W.ONE_POINT, W.SETTLE_IT, W.WHAT_NOW, W.WHAT_NEXT, W.CARRY_OUT, W.ANSWER_THEM, DESK_TOOLS, THINGS.map(page)];
  const print = createHash("sha256").update(JSON.stringify(words)).digest("hex").slice(0, 16);
  assert.equal(print, SEAL.print, `五步的问话、工具说明或目录变了（新指纹 ${print}）。先跑斧头案：npx tsx scripts/stand-in/mother.ts --posts axe --tag 改了什么 …（scripts/stand-in/README.md），跟上一次的回话并排读。更差就撤回；更好才更新 SEAL。`);
});
