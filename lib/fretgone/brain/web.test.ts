import assert from "node:assert/strict";
import { test } from "node:test";
import { cited } from "./web";

test("标号只列它标到的网址，重新编号；超出的标号拿掉", () => {
  const all = ["https://a.com", "https://b.com", "https://c.com"];
  assert.deepEqual(cited("甲。[3] 乙。[1][9]", all), { found: "甲。[1] 乙。[2]", sources: ["https://c.com", "https://a.com"] });
});

test("正文带链接：标号拿掉，带括号的网址不截断，编出来的链接只留名字", () => {
  const url = "https://www.law.cornell.edu/wex/hoa_(x)";
  assert.deepEqual(cited(`A.[2] See [Cornell](${url}), [Fake](https://no.com/(y)).`, [url]), { found: `A. See [Cornell](${url}), Fake.`, sources: [] });
});
