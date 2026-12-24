import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { dropStateAsk, stateKnownFor } from "./state-ask";
import { stateNamed } from "./states";
import { directorUnopposed, notForDirector } from "@/lib/fretgone/features/home-kind";
import { MANIFEST_BY_ID } from "@/lib/fretgone/features/defs";
import { asksForAll, HAZARD_ID, needsHazardReport, needsPresuitOffer, PRESUIT_ID, petitionMode, lostPressure, workWasElsewhere } from "./first-step";
import { has } from "./signs-fake";

// 认处境由判断模型做（句子的考题在 scripts/signs-exam.ts）；这里只考确定信息那一半。
const suit = has("wants_suit");
assert.equal(needsPresuitOffer(suit, "I'm in Florida and I want to sue them."), true);
assert.equal(needsPresuitOffer(suit, "I want to sue the HOA"), false); // 不知道州
assert.equal(needsPresuitOffer(suit, "Texas HOA, I want to sue them"), false);
assert.equal(needsPresuitOffer(suit, "Wisconsin HOA, single family home, I want to sue them"), false);
assert.equal(needsPresuitOffer(suit, "Wisconsin condo association, I am going to file a lawsuit"), true);
assert.equal(needsPresuitOffer(suit, "Florida HOA is foreclosing on my home, can I sue them?"), false);
assert.equal(needsPresuitOffer(has("wants_suit", "sued"), "Florida HOA sued me, I want to sue them back"), false);
assert.equal(needsPresuitOffer(has("got_offer"), "Florida HOA mailed me a Statutory Offer"), true);
assert.equal(needsPresuitOffer(suit, "I want to sue the HOA", ["Florida"]), true);
assert.ok(MANIFEST_BY_ID[PRESUIT_ID]);
// 霉菌、潮湿：只在读到规定的州带出来
const danger = has("hazard");
const MOLDY = "end unit in our co-op, mold for over a year. The board won't inspect.";
assert.equal(needsHazardReport(danger, `I live in California, ${MOLDY}`), true);
assert.equal(needsHazardReport(danger, MOLDY, ["Massachusetts"]), true);
assert.equal(needsHazardReport(danger, MOLDY), false);
assert.equal(needsHazardReport(danger, `I live in Texas, ${MOLDY}`), false);
assert.equal(needsHazardReport(danger, "Our fire exits are chained shut."), true);
assert.equal(needsHazardReport(has(), "Our fire exits are chained shut."), false);
assert.ok(MANIFEST_BY_ID[HAZARD_ID]);
// 全部帮我办 + 罢免或开会（起因帖 13ll87n）
assert.equal(asksForAll("Handle all of it. Write whatever she needs now"), true);
assert.equal(asksForAll("全部帮我办"), true);
assert.equal(asksForAll("How do I handle the pool closure?"), false);
assert.equal(petitionMode("She got over 50% of owners to sign a petition for the president to step down"), "remove");
assert.equal(petitionMode("We want to call a special meeting about the budget"), "meeting");
assert.equal(petitionMode("The board cancelled the vote on the budget"), null);
assert.equal(petitionMode("They want me to remove my fence before the board meeting. I signed nothing"), null);
{
  // 起因帖 1du70tr：协会叫人挖了管子，之后水压只剩一点
  const TX = "Outside, some guys were digging in someone's yard and said it would be restored shortly. I emailed the HOA. Now my water pressure is very low. Upstairs is just a trickle.";
  assert.equal(workWasElsewhere(TX), true);
  // 是别人嫌水压低；和水无关；没有协会
  assert.equal(lostPressure("The HOA said somebody complained about low water pressure so they were fixing it."), false);
  // 动了自己家的，或共用地方，停工信照写
  assert.equal(workWasElsewhere("They were digging in someone's yard and then dug up my front yard too"), false);
  assert.equal(workWasElsewhere("The board had a contractor working on my property"), false);
  assert.equal(workWasElsewhere("Crews are digging in the common area and in a neighbor's yard"), false);
}
// 写了州就认出来，不再反问（缺口第 3 条）。
assert.deepEqual(stateNamed("I'm currently on an NC HOA Condo Board."), ["north carolina"]);
assert.deepEqual(stateNamed("[MN] [Condo] Need Some Advice"), ["minnesota"]);
assert.deepEqual(stateNamed("The NE condo building floods."), []);
assert.equal(stateKnownFor("Our VA townhouse floods."), true);
assert.equal(stateKnownFor("I own in MD and my partner is in VA.", ["virginia", "maryland"]), false);
assert.equal(stateKnownFor("We moved here from Florida."), false);
assert.equal(dropStateAsk("Hold the meeting and report the books. Which state is your HOA in?"), "Hold the meeting and report the books.");
assert.equal(dropStateAsk("Which state is your HOA in, and is it a condo?"), "Is it a condo?");
assert.equal(dropStateAsk("Take photos.\n\nWhat state are you in?"), "Take photos.");
assert.equal(dropStateAsk("Tell me which state you're in and I'll check the law. Send the letter today."), "Send the letter today.");
assert.equal(dropStateAsk("先拍照。请问房子在哪个州？"), "先拍照。");
assert.equal(dropStateAsk("Which state is your HOA in?"), "Which state is your HOA in?");
assert.equal(dropStateAsk("What state is the roof in?"), "What state is the roof in?");
assert.equal(dropStateAsk("Write to the state office. Which state agency has your records?"), "Write to the state office. Which state agency has your records?");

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
// 年会选举在即、自己这边有人参选，是去赢选举，不是罢免（si745k）
assert.equal(petitionMode("We want to vote out the whole board at the annual meeting on March 3. We have five candidates and are collecting proxies"), "election");
assert.equal(petitionMode("We want to recall the board. We signed a petition and collected proxies before the annual meeting"), "remove");
