import assert from "node:assert/strict";
import { ownPlace, toOffice } from "./own-place";

const offers = (...ids: string[]) => ids.map((id) => ({ id }));
assert.equal(ownPlace(offers("petition"), "I want to recall the board."), true, "签名页自己就把事办了，不再多写信");
assert.equal(ownPlace(offers("records")), false);
// 禁止令：牵涉董事会的，信照写；纯粹是邻居的事，不写。
assert.equal(ownPlace(offers("harassment-order"), "我和邻居（现任业委会成员）吵架，他拿斧头威胁我。"), false);
assert.equal(ownPlace(offers("harassment-order", "photo-log"), "The board member next door threatened me."), false);
assert.equal(ownPlace(offers("harassment-order"), "A man down the street follows me to my car."), true);
assert.equal(ownPlace(offers("harassment-order", "emergency"), "The HOA president threatened me."), true);
// 正在申请禁止令，信不能写给那个人。
assert.ok(toOffice("Subject: Threats by a board member\n\nTo the Board of Directors,\n\nI am writing..."));
assert.ok(toOffice("Dear Police Chief,\n\nI reported..."));
assert.ok(!toOffice("Dear Neighbor,\n\nPlease stop filming my children."));
assert.ok(!toOffice("Subject: Your conduct as a board member\n\nDear Mr. Smith,\n\nStop."));
console.log("own-place ok");
