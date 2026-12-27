import assert from "node:assert/strict";
import { photoTag, taggedRef } from "./photo-look";

const tag = photoTag("0123456789", "s");
assert.equal(taggedRef(`notice\n\n${tag}\n1. x`, "s"), "0123456789");
// 自己编的、换了案号的、没有钥匙的都不认。
assert.equal(taggedRef(`Photos on file: 0123456789.${"0".repeat(24)}`, "s"), "");
assert.equal(taggedRef(tag.replace("0123456789", "9876543210"), "s"), "");
assert.equal(photoTag("0123456789", ""), "");
console.log("ok: photo-look");
