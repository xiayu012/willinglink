import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { stateNamed } from "./states";
import { directorUnopposed, notForDirector } from "@/lib/fretgone/features/home-kind";
import { lostPressure, workWasElsewhere } from "./first-step";

{
  // 起因帖 1du70tr：协会叫人挖了管子，之后水压只剩一点
  const TX = "Outside, some guys were digging in someone's yard and said it would be restored shortly. I emailed the HOA. Now my water pressure is very low. Upstairs is just a trickle.";
  assert.equal(workWasElsewhere(TX), true);
  // 是别人嫌水压低
  assert.equal(lostPressure("The HOA said somebody complained about low water pressure so they were fixing it."), false);
  // 动了自己家的，或共用地方，停工信照写
  assert.equal(workWasElsewhere("They were digging in someone's yard and then dug up my front yard too"), false);
  assert.equal(workWasElsewhere("The board had a contractor working on my property"), false);
  assert.equal(workWasElsewhere("Crews are digging in the common area and in a neighbor's yard"), false);
}
// 写了州就认出来（缺口第 3 条）。
assert.deepEqual(stateNamed("I'm currently on an NC HOA Condo Board."), ["north carolina"]);
assert.deepEqual(stateNamed("[MN] [Condo] Need Some Advice"), ["minnesota"]);
assert.deepEqual(stateNamed("The NE condo building floods."), []);

// 董事不拿对付自己董事会的那几样（缺口第 45 条）。
const UZ = "I'm currently on an NC HOA Condo Board. New Board President just resigned and was not following our Bylaws and kept major financials expenses hidden from our Board -- he resigned when he was confronted.";
assert.equal(directorUnopposed(UZ), true);
for (const id of ["director-record", "missing-money", "court-records", "hold-meeting"]) assert.equal(notForDirector(id, UZ), true, id);
for (const id of ["records", "board-seats", "bank-access", "petition"]) assert.equal(notForDirector(id, UZ), false, id);
assert.equal(notForDirector("missing-money", "I am the treasurer and found personal charges on the association card."), false);
assert.equal(directorUnopposed("Recently joined a board (new to this)."), true);
assert.equal(directorUnopposed("I am on a board. The president spends money without a board vote."), false);
assert.equal(directorUnopposed("I'm on the board but the other directors keep me out of the accounts."), false);
assert.equal(directorUnopposed("I'm a director and the president refuses to show me the bank statements."), false);
assert.equal(directorUnopposed("I'm on the architectural review board."), false);
assert.equal(directorUnopposed("I was on the board years ago."), false);
assert.equal(directorUnopposed("I'm not on the board. The board will not hold a meeting."), false);
console.log("first step ok");
