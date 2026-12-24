// 认处境的新老对照：同一批句子，老正则和判断模型各答一遍。跑法：npx tsx scripts/signs-exam.ts（要 AI_GATEWAY_API_KEY，几分钱以内）。
// 每句一次请求问完全部问话；答过的存在 .paid-batch/signs.json，问话或句子没变不再问；一次没问成就停。
import "./fresh-feature-index.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import { judge, JUDGE_MODEL } from "@/lib/fretgone/brain/judge";
import { SIGNS, type Sign } from "@/lib/fretgone/brain/signs";
import { activeNow } from "@/lib/fretgone/brain/urgent";
import * as F from "@/lib/fretgone/brain/first-step";
import { needsTheRule } from "@/lib/fretgone/brain/show-rule";
import { needsEveryHome } from "@/lib/fretgone/brain/every-home";
import { needsChase } from "@/lib/fretgone/brain/no-answer";
import { needsAnswer } from "@/lib/fretgone/brain/ask-rule";

const OLD: Record<Sign, (s: string) => boolean> = {
  repair_now: (s) => activeNow([s]),
  remove_or_sign: (s) => F.needsRecall(s) || F.asksSignLink(s),
  sign_link: F.asksSignLink,
  sued: (s) => /\b(?:is|are|was|got|been|being) sued|sued (?:me|us)|served with|被告了|被起诉|传票/i.test(s),
  wants_suit: (s) => F.needsPresuitOffer(s, ["Florida"]),
  got_offer: (s) => /presuit mediation|pre-suit mediation|statutory offer|request for resolution|notice of claim|起诉前调解/i.test(s),
  chase_dues: F.needsDuesChase,
  no_meeting: F.needsOverdueMeeting,
  hazard: (s) => F.needsHazardReport(s, ["California"]),
  many_unpaid: F.needsDuesPlan,
  revive: F.needsRestart,
  no_reply: (s) => Boolean(needsChase(s)),
  low_pressure: F.needsPressureRepair,
  work_next_door: F.needsOtherHome,
  renter_between: F.needsWhoHandles,
  director_money: (s) => F.directorTools(s).includes("bank-access"),
  empty_seats: (s) => F.directorTools(s).includes("board-seats"),
  dug_elsewhere: F.workWasElsewhere,
  shut_out: F.leftClosedSession,
  do_it_all: F.asksForAll,
  election: (s) => F.petitionMode(s) === "election",
  removing: (s) => F.petitionMode(s) === "remove",
  call_meeting: (s) => F.petitionMode(s) === "meeting",
  fined: (s) => needsTheRule(s)?.add === "fine-dispute",
  noticed: (s) => needsTheRule(s)?.add === "violation-response",
  charged: (s) => needsTheRule(s)?.add === "account-dispute",
  collecting_votes: (s) => needsEveryHome(s)?.add === "petition",
  watch_count: (s) => needsEveryHome(s)?.add === "who-handles",
  owners_not_asked: (s) => needsEveryHome(s)?.fork === "put-it-to-every-home",
  others_too: (s) => needsEveryHome(s)?.fork === "others-have-it-too",
  is_it_allowed: (s) => Boolean(needsAnswer(s)),
};

// [问话, 应当成立的句子, 不应当成立的句子]。句子取自现有测试、电脑串的试验稿和线上复问。
const CASES: [Sign, string[], string[]][] = [
  ["repair_now", ["Water has been coming through my bedroom ceiling since this morning, condo in Arizona, HOA owns the roof.", "There is a steady drip from my light fixture and the bucket is almost full. HOA office is shut.", "我家天花板在滴水，桶都快满了，物业没人接电话。公寓。", "Our furnace room is run by the condo association and the building has been freezing since last night."], ["My condo roof leaked last spring and the HOA still has not repaid me for the drywall.", "How do emergency repairs work without a manager?"]],
  ["remove_or_sign", ["How do we get this whole HOA board out? They gave the landscaping job to a cousin.", "Most of us have lost faith in the five people running our HOA and would like new ones before their terms end.", "A bunch of us in the HOA want the whole board out.", "我们小区想把现在的业委会换掉，大家都同意，该怎么弄？"], ["My HOA fined me $50 because my trash can was out. Can they do that?", "I'm running for our HOA board next month. How do I collect proxies?"]],
  ["sign_link", ["Is there a link they can sign?", "Is there somewhere my HOA neighbors can put their names online to back this request?", "有没有能签名的链接？"], ["Can they sign the letter?", "I signed the lease; here is a link."]],
  ["sued", ["A process server handed me papers yesterday, the HOA is taking me to court over my fence.", "Florida HOA sued me last week.", "协会把我告了，我收到传票了。"], ["I want to sue the HOA.", "The HOA fined me."]],
  ["wants_suit", ["I'm in Florida and our HOA keeps denying my patio cover. I want to sue them.", "Tampa, FL. The board ignores me for two years, should I take them to court?", "The HOA board ruined my patio and I am done talking, I want a judge to decide.", "我住佛罗里达，协会一直不批我的后院，我想起诉协会"], ["Florida HOA sued me last week.", "I want to sue my contractor in Florida."]],
  ["got_offer", ["Florida HOA mailed me a Statutory Offer to Participate in Presuit Mediation, what now?"], ["Florida, how do I ask the board for a new gate code?"]],
  ["chase_dues", ["I'm the treasurer of our HOA. Lot 14 has not sent a cent since March."], ["I'm behind on my own HOA dues.", "I am on the board of my condo and a neighbor parks in my spot."]],
  ["no_meeting", ["Our HOA has not called an annual meeting in three years and nobody was ever elected.", "The last time owners got to vote for the condo board was 2021."], ["The board election is next month, can I run?"]],
  ["hazard", ["Two fire exits in our condo building are chained shut. I told the board in October and nothing changed.", "The third floor balcony railing at our condo wobbles badly, the association said they'd look at it six months ago.", "Raw sewage is backing up behind our condo and the association won't fix it", "In California, end unit in our co-op, mold for over a year. The board won't inspect and says to open a window.", "协会不管，小区停水三天了，找谁投诉？"], ["The HOA says my fence is too tall", "The board raised the water bill and won't explain", "The HOA reported me to the city for an unsafe deck"]],
  ["many_unpaid", ["I'm on the board and several owners have stopped paying their HOA dues."], ["I'm behind on my HOA dues and can't pay."]],
  ["revive", ["Our HOA was dissolved years ago and a few of us owners want to get it running again."], ["The HOA says my fence is too tall."]],
  ["no_reply", ["I sent the HOA board an email three weeks ago about the fence and never heard back.", "We submitted our request to the association in May. No response.", "My certified letter to the management company has been ignored for a month.", "我给协会发了两封信，一直没有回复。"], ["I sent the HOA an email and they replied the same day.", "Should I email the board? They never answer anyone.", "My HOA ignored the loud neighbor."]],
  ["low_pressure", ["Guys were digging in someone's yard. I emailed the HOA. Now my water pressure is very low. Upstairs is just a trickle."], ["The HOA says I must pressure wash my driveway", "The HOA said somebody complained about low water pressure so they were fixing it."]],
  ["work_next_door", ["My upstairs neighbor needs to have their part of the dryer vent cleaned from inside their unit, which I do not have access to. I asked the HOA and they said maybe I can ask him."], ["The HOA needs access to my unit to clean the vents.", "My upstairs neighbor is loud and the HOA does nothing."]],
  ["renter_between", ["We rent a house and the HOA fined us three times. The leasing company says it is between us and the HOA.", "I'm a tenant. My landlord won't answer and the association keeps sending violations."], ["I own the home and rent it out. The HOA fined me and my tenant ignores me.", "I'm a tenant and my landlord won't fix the heater."]],
  ["director_money", ["I'm currently on an NC HOA Condo Board. We are finding money taken from wrong accounts."], ["The HOA president spent money without board approval and I am just an owner."]],
  ["empty_seats", ["I'm on our HOA board. The president resigned, only 3 of us left now."], ["I am on the board of my condo and a neighbor parks in my spot."]],
  ["dug_elsewhere", ["Outside, some guys were digging in someone's yard. Now my water pressure is very low."], ["They were digging in someone's yard and then dug up my front yard too", "Crews are digging in the common area and in a neighbor's yard"]],
  ["shut_out", ["I'm a director and they made me leave the executive session."], ["The board held an executive session, which I attended."]],
  ["do_it_all", ["Handle all of it. Write whatever she needs now", "全部帮我办"], ["How do I handle the pool closure?"]],
  ["election", ["We want to vote out the whole board at the annual meeting on March 3. We have five candidates and are collecting proxies"], ["We want to recall the board. We signed a petition and collected proxies before the annual meeting"]],
  ["removing", ["She got over 50% of owners to sign a petition for the president to step down"], ["The board cancelled the vote on the budget", "They want me to remove my fence before the board meeting. I signed nothing"]],
  ["call_meeting", ["We want to call a special meeting about the budget"], ["The board cancelled the vote on the budget"]],
  ["fined", ["My HOA fined me $500 for my fence.", "I was fined by the condo board with no hearing.", "协会罚了我 200 块。"], ["Can my HOA fine me if I put up a shed?", "I haven't received a fine yet but the HOA keeps emailing.", "My neighbor got a fine from the HOA."]],
  ["noticed", ["Today we got a letter from our HOA saying our removable window fans are a violation.", "I received a violation notice from the HOA about my lawn.", "收到小区协会的违规通知，说我的车不能停门口。"], ["My neighbor got a violation letter from the HOA.", "I want to see the HOA's financial records."]],
  ["charged", ["The HOA charged us every time the tree branches hung over the neighbor's yard."], ["My HOA fined me $500 for my fence."]],
  // 别人的事不算他自己的（真帖上看出来的：董事讲别家被罚、转新闻）。
  ["fined", [], ["I'm on the board. We fined an owner $500 last week and they are furious.", "News story: an HOA fined a retiree $1,000 over her flag."]],
  ["noticed", [], ["As board president I sent the owner at lot 7 a violation notice.", "News story: an HOA cited a family for their playhouse and then sued."]],
  ["sued", [], ["News story: an HOA sued a family for their playhouse."]],
  ["collecting_votes", ["We keep missing quorum at our HOA election and the same directors stay.", "We are trying to recall the HOA president and need to collect proxies from owners.", "我们协会改选总是人数不够。"], ["The board election is next month, can I run?"]],
  ["watch_count", ["Our HOA election is Friday and I want someone to watch the count.", "小区协会选举，我们要监票。"], ["The board election is next month, can I run?"]],
  ["owners_not_asked", ["The board of our Texas HOA passed a $4,000 special assessment without a vote of the owners.", "Our condo board wants to amend the bylaws and every owner has to vote on it.", "董事会没经过业主投票就加收了一笔摊派。", "I live in an HOA in upstate New York, 500+ townhouses. The board sent a letter: WE NEED TO VOTE, PLEASE VOTE 'YES' to approve the 1988 governing documents."], ["I got a late fee on my dues and I paid on time.", "The board denied my application to install solar panels."]],
  ["others_too", ["Several of us in the condo got the same letter from the board and we want to answer it together.", "My neighbors are also upset about the HOA's new towing and we want to push back as a group.", "小区协会乱收费，好几户都遇到了，我们想一起找协会。"], ["The HOA fined me for a shed but my neighbors have sheds and weren't fined.", "Several of us at work got the same parking ticket."]],
  ["is_it_allowed", ["Can my HOA really make me repaint my front door?", "Is this legal? The board added a new fee without a vote.", "协会不让我装充电桩，这合法吗？"], ["The HOA fined me $200.", "Can you help me write to the board about the roof?"]],
];

(async () => {
  const keys = Object.keys(SIGNS) as Sign[];
  const questions = keys.map((k) => SIGNS[k]);
  const file = ".paid-batch/signs.json";
  const cache: Record<string, number[]> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  let usd = 0, n = 0, oldRight = 0, newRight = 0;
  const wrong: Record<"old" | "new", string[]> = { old: [], new: [] };
  for (const [key, yes, no] of CASES) {
    for (const [s, want] of [...yes.map((s) => [s, true] as const), ...no.map((s) => [s, false] as const)]) {
      const input = `What the person said:\n${s}\n\nLatest message:\n${s}`;
      const h = crypto.createHash("sha256").update(JSON.stringify([JUDGE_MODEL, input, questions])).digest("hex");
      if (!cache[h]) {
        const got = await judge(input, questions);
        usd += got.usd;
        if (!got.p) throw new Error("judge did not answer; stopping");
        cache[h] = got.p;
        fs.mkdirSync(".paid-batch", { recursive: true });
        fs.writeFileSync(file, JSON.stringify(cache));
      }
      const p = cache[h][keys.indexOf(key)];
      n++;
      if (OLD[key](s) === want) oldRight++; else wrong.old.push(`${key} 应${want ? "是" : "否"}: ${s.slice(0, 90)}`);
      if (p >= 0.5 === want) newRight++; else wrong.new.push(`${key} 应${want ? "是" : "否"} p=${p.toFixed(2)}: ${s.slice(0, 90)}`);
    }
  }
  console.log(`共 ${n} 问：老办法对 ${oldRight}，判断模型对 ${newRight}；花费 $${usd.toFixed(5)}`);
  console.log(`老办法错的:\n  ${wrong.old.join("\n  ")}\n判断模型错的:\n  ${wrong.new.join("\n  ")}`);
})();
