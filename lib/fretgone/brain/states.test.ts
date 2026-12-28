import assert from "node:assert/strict";
import { fitsState } from "./near-notes";
import { stateNamed } from "./states";

// 中文说的州（2026-12-26 线上真问过的两句）。
assert.deepEqual(stateNamed("加州的公寓，楼上漏水"), ["california"]);
assert.deepEqual(stateNamed("我在新泽西的公寓"), ["new jersey"]);
assert.deepEqual(stateNamed("西弗吉尼亚的房子"), ["west virginia"]);
assert.deepEqual(stateNamed("弗吉尼亚的房子"), ["virginia"]);
assert.deepEqual(stateNamed("德州小区"), ["texas"]);
assert.deepEqual(stateNamed("我的房子漏水了"), []);
assert.deepEqual(stateNamed("My HOA in Arizona"), ["arizona"]);
// 人名、街名、牌子不是州。
for (const t of ["Our HOA president Virginia Cole keeps fining me $50.", "Our president, Virginia, keeps fining me.", "I live on Washington Street.", "They painted Delaware Avenue HOA signs", "I'm Virginia. I own 12 Montana Court.", "We chose Georgia Pacific siding.", "I got a letter from Virginia about my fence", "a house in Washington Heights", "Thanks,\nVirginia", "Virginia's dog barks", "Dr. Jane Doe, MD called me", "Kaye Bender, PA sent a letter"]) assert.deepEqual(stateNamed(t), [], t);
// 说得准的写法。
for (const [t, s] of [["Austin TX", "texas"], ["I'm in Austin TX and my HOA fined me", "texas"], ["12 Palm Way, Miami, FL 33101", "florida"], ["Miami FL 33101", "florida"], ["Florida", "florida"], ["Virginia", "virginia"], ["Florida. My HOA fined me", "florida"], ["our Florida HOA", "florida"], ["Virginia law", "virginia"], ["we are in Virginia and the board", "virginia"], ["northern Virginia townhouse", "virginia"], ["My HOA in Florida fined me $100 for my fence.", "florida"], ["We're from Georgia.", "georgia"], ["in Reading, PA", "pennsylvania"], ["Richmond, Virginia 23220", "virginia"], ["a condo in Richmond, Virginia and", "virginia"], ["It's Ohio", "ohio"], ["12 Alder Court, Fairfax County, Virginia. The board", "virginia"], ["i live in florida", "florida"], ["(Texas) board ignores us", "texas"], ["Our condo in Washington, D.C.", "district of columbia"], ["the town in New York where I live", "new york"], ["Texas - HOA fined me", "texas"], ["North Carolina homeowners association", "north carolina"]] as const) assert.deepEqual(stateNamed(t), [s], t);
// 提醒写了州名的，只给那个州。
assert.ok(fitsState("内华达等州对垃圾桶有下限", "NV") && !fitsState("内华达等州对垃圾桶有下限", "TX") && !fitsState("内华达等州对垃圾桶有下限", ""));
assert.ok(fitsState("想停缴物业费：别停", ""));
console.log("states ok");
process.exit(0);
