import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { dropStateAsk, stateKnownFor } from "./state-ask";
import { stateNamed } from "./states";
import { directorUnopposed, notForDirector } from "@/lib/fretgone/features/home-kind";
import { MANIFEST_BY_ID } from "@/lib/fretgone/features/defs";
import { asksForAll, HAZARD_ID, needsHazardReport, needsPresuitOffer, needsWhoHandles, PRESUIT_ID, petitionMode, lostPressure, needsOtherHome, needsPressureRepair, workWasElsewhere, directorTools } from "./first-step";

const yes = [
  "I'm in Florida and our HOA keeps denying my patio cover. I want to sue them.",
  "Tampa, FL. The board ignores me for two years, should I take them to court?",
  "California condo, thinking of filing a lawsuit over the rule against my satellite dish",
  "We are the board of an HOA in Indiana and want to take the owner to court over the shed",
  "Wisconsin condo association, I am going to file a lawsuit",
  "我住佛罗里达 Florida，协会一直不批我的后院，我想起诉协会",
  "Florida HOA mailed me a Statutory Offer to Participate in Presuit Mediation, what now?",
];
const no = [
  "I want to sue the HOA", // 不知道州
  "Texas HOA, I want to sue them", // 这个州没有
  "Wisconsin HOA, single family home, I want to sue them", // 威斯康星只管公寓
  "Florida HOA sued me last week, I want to sue them back", // 已经被告
  "Florida HOA is foreclosing on my home, can I sue them?", // 欠款不归它
  "Florida, how do I ask the board for a new gate code?",
  "I want to sue my contractor in Florida",
];
for (const x of yes) assert.equal(needsPresuitOffer(x), true, x);
for (const x of no) assert.equal(needsPresuitOffer(x), false, x);
assert.equal(needsPresuitOffer("I want to sue the HOA", ["Florida"]), true);
assert.ok(MANIFEST_BY_ID[PRESUIT_ID]);
// 向监管部门举报：协会不管的停水、污水、消防、建筑危险
for (const x of [
  "I live in rural North Carolina. Our POA fired the wastewater operator and the pumps burned out. The townhomes have had no water since May 7 and the board blames lightning.",
  "HOA in Pennsylvania controls our water. It is brown water for weeks and they ignore us",
  "Raw sewage is backing up behind our condo and the association won't fix it",
  "The fire alarms in our condo building have not worked for months. Who can I report the HOA to?",
  "Our condo balcony is rotting and unsafe, the board refuses to do anything",
  "协会不管，小区停水三天了，找谁投诉？",
]) assert.equal(needsHazardReport(x), true, x);
for (const x of [
  "The HOA says my fence is too tall",
  "There is a roof leak in my condo and the board won't fix it", // 报修信
  "My HOA fined me for the sprinklers on my lawn and won't answer",
  "The board raised the water bill and won't explain",
  "There is no water in my kitchen sink", // 自己家，没提协会
  "The HOA reported me to the city for an unsafe deck",
]) assert.equal(needsHazardReport(x), false, x);
// 霉菌、潮湿：只在读到规定的州带出来（起因帖 1qv0x2d）
const MOLDY = "end unit in our co-op, mold for over a year. The board won't inspect and says to open a window. The sprinklers hit the wall at night.";
assert.equal(needsHazardReport(`I live in California, ${MOLDY}`), true);
assert.equal(needsHazardReport(MOLDY, ["Massachusetts"]), true);
assert.equal(needsHazardReport(MOLDY), false); // 还不知道哪个州
assert.equal(needsHazardReport(`I live in Texas, ${MOLDY}`), false);
assert.equal(needsHazardReport("California. The HOA reported me to the city for mold on my deck since May"), false);
assert.equal(needsHazardReport("California HOA wants me to repaint my door"), false);
assert.ok(MANIFEST_BY_ID[HAZARD_ID]);
// 租客夹在房东和协会中间
for (const [x, want] of [
  ["We rent a house and the HOA fined us three times. The leasing company says it is between us and the HOA.", true],
  ["I'm a tenant. My landlord won't answer and the association keeps sending violations.", true],
  ["I'm a tenant and my landlord won't fix the heater.", false], // 没有协会
  ["I own the home and rent it out. The HOA fined me and my tenant ignores me.", false], // 他是业主
  ["The HOA fined me for a trash bin.", false],
] as [string, boolean][]) assert.equal(needsWhoHandles(x), want, x);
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
  assert.equal(needsPressureRepair(TX), true);
  assert.equal(workWasElsewhere(TX), true);
  // 是别人嫌水压低；和水无关；没有协会
  assert.equal(lostPressure("The HOA said somebody complained about low water pressure so they were fixing it."), false);
  assert.equal(needsPressureRepair("The HOA says I must pressure wash my driveway"), false);
  assert.equal(needsPressureRepair("My water pressure is low"), false);
  // 动了自己家的，或共用地方，停工信照写
  assert.equal(workWasElsewhere("They were digging in someone's yard and then dug up my front yard too"), false);
  assert.equal(workWasElsewhere("The board had a contractor working on my property"), false);
  assert.equal(workWasElsewhere("Crews are digging in the common area and in a neighbor's yard"), false);
}
// 活只能从楼上屋里干（起因帖 1l88w3y）
assert.equal(needsOtherHome("My upstairs neighbor needs to have their part of the dryer vent cleaned from inside their unit, which I do not have access to. I asked the HOA and they said maybe I can ask him."), true);
assert.equal(needsOtherHome("The HOA needs access to my unit to clean the vents."), false);
assert.equal(needsOtherHome("Water is leaking from upstairs and the plumber needs access to the unit above. The HOA is silent."), false);
assert.equal(needsOtherHome("My upstairs neighbor is loud and the HOA does nothing."), false);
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
// 董事账乱缺人放现成那几样（缺口清单第 26 条，uz6do5 原话）
assert.deepEqual(directorTools("I'm currently on an NC HOA Condo Board. The president resigned. We are finding money taken from wrong accounts, only 3 of us left now."), ["bank-access", "board-manager", "board-seats"]);
assert.deepEqual(directorTools("The HOA president spent money without board approval and I am just an owner."), []);
assert.deepEqual(directorTools("I am on the board of my condo and a neighbor parks in my spot."), []);
