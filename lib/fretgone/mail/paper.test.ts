import assert from "node:assert/strict";
import { paperLetter } from "./paper";

const day = new Date(2026, 11, 24);
const plain = paperLetter("To the Board of Directors:\n\nPlease stop it.\n\nSincerely,\nAna Test", day);
assert.match(plain, /^December 24, 2026\n\nFrom:\n_+\n_+\n\nMail to:\n_+\n_+\n\nTo the Board/);
assert.match(plain, /Sincerely,\n\n\n_+\nAna Test$/);
// 日期、两个地址、签名线都有的，原样。
const full = "March 3, 2026\nAna Test\n12 Oak Lane, Columbus, OH 43004\n\nBoard of Directors\n1 Main St, Columbus, OH 43004\n\nDear Board,\n\nx\n\nSincerely,\n\n______\nAna";
assert.equal(paperLetter(full, day), full);
assert.match(paperLetter("Dear Board,\nx", day), /x\n\n\nSignature: _+$/);
// 线上那封：信头自带 To、From、Date 行。
const headed = paperLetter("To: Board of Directors, [HOA name]\nFrom: Ana Test, 12 Oak Lane\nDate: [date]\n\nDear Board Members,\n\nx\n\nSincerely,\nAna", day);
assert.match(headed, /^To: Board of Directors, \[HOA name\]\n_+\n_+\nFrom: Ana Test, 12 Oak Lane\n_+\n_+\nDate: \[date\]\n\nDear/);
console.log("paper ok");
