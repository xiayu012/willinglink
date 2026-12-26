import assert from "node:assert/strict";
import { FAR, farFor, fitsState } from "./similar-routes";
import { stateNamed } from "./states";

// 中文说的州（2026-12-26 线上真问过的两句）。
assert.deepEqual(stateNamed("加州的公寓，楼上漏水"), ["california"]);
assert.deepEqual(stateNamed("我在新泽西的公寓"), ["new jersey"]);
assert.deepEqual(stateNamed("西弗吉尼亚的房子"), ["west virginia"]);
assert.deepEqual(stateNamed("弗吉尼亚的房子"), ["virginia"]);
assert.deepEqual(stateNamed("德州小区"), ["texas"]);
assert.deepEqual(stateNamed("我的房子漏水了"), []);
assert.deepEqual(stateNamed("My HOA in Arizona"), ["arizona"]);
// 提醒写了州名的，只给那个州。
assert.ok(fitsState("内华达等州对垃圾桶有下限", "NV") && !fitsState("内华达等州对垃圾桶有下限", "TX") && !fitsState("内华达等州对垃圾桶有下限", ""));
assert.ok(fitsState("想停缴物业费：别停", ""));
assert.ok(farFor("楼上漏水") > FAR && farFor("a leak") === FAR);
console.log("states ok");
process.exit(0);
