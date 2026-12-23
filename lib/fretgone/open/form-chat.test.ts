import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { clean, formById, stating } from "./form-chat";

const tow = formById("tow-notice")!;

// 字段收拾：类型、枚举、长度
assert.deepEqual(clean(tow, { state: "Florida", noSign: true, noNotice: false, when: " Dec 10 ", bogus: "x", amount: "" }), { state: "Florida", noSign: true, when: "Dec 10" });
assert.deepEqual(clean(tow, { state: "Atlantis" }), {});
// 名字、金额等字符串必须出现在用户说过的话里
// 中文话里的英文转述：整句叙述放行，短字段（名字）仍要在原话里
assert.equal(stating(tow, { company: "Fast Tow" }, "他们把我的车拖走了").company, undefined);
assert.ok(String((stating(tow, { when: "Since March the neighbor insulted my children and later threatened me with an axe" }, "三月起邻居骂我的孩子，后来拿斧头威胁我") as Record<string, string>).when).includes("axe"));
assert.deepEqual(stating(tow, { amount: "$480", name: "Zed", company: "Fast Tow", when: "last week" }, "They charged me $480 and Fast Tow took it"), { amount: "$480", company: "Fast Tow", when: "last week" });
console.log("form values ok");
