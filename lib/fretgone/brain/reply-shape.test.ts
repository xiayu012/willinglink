import assert from "node:assert/strict";
import { honest } from "./claimed";
import { flaws } from "./reply-shape";
import { typedOffers } from "./typed-calls";

const kinds = (t: string) => flaws(t).map((f) => f.kind);
// 每类一条自编的例子。
assert.deepEqual(kinds("It also asks the board to name a date.\n\nSend it by mail."), ["headless"]);
assert.deepEqual(kinds("1. Ask for the minutes.\n2. Ask for the budget."), ["bare-list"]);
assert.deepEqual(kinds("The letter asks for:"), ["empty-lead"]);
assert.deepEqual(kinds('Do this first.\n\n[Offer: before-you-buy, "Ask before you buy"]'), ["marker"]);
assert.deepEqual(kinds("Keep a dated copy of everything you send to the board.\n\nKeep a dated copy of everything you send to the board."), ["repeat"]);
assert.deepEqual(kinds("First.\n\n\n\nSecond."), ["gap"]);
assert.deepEqual(kinds("The board must answer ()."), ["debris"]);
// 正常回话不报。
assert.deepEqual(kinds("It depends on your bylaws. Here is what to do:\n\n1. Ask for them.\n\n## Then\n\nIt's usually quick..."), []);

// 上面几类里，发出去之前代码能收拾的：收拾完不再报。
const card = [{ id: "repair", title: "Get it repaired" }];
assert.deepEqual(kinds(honest("I've put a letter in your cart. It also asks the board for a date.\n\nReport the damage today and keep the photos.", card, [])).filter((k) => k === "headless"), []);
assert.deepEqual(kinds(honest("I've put two letters in your cart:\n\n1. Ask for an election.\n2. Ask for a meeting.", card, [])).filter((k) => k === "bare-list"), []);
assert.deepEqual(kinds(typedOffers('Do this first.\n\n[Offer: before-you-buy, "Ask before you buy"]').text), []);
assert.equal(typedOffers("Here is the letter:\n\n---\n\n\n\nTo the Board").text, "Here is the letter:\n\n---\n\nTo the Board");
console.log("reply-shape ok");

// 内部叫法换成人话。
import { featureById } from "@/lib/fretgone/features/registry";
const title = featureById("fell-on-mine")!.title;
assert.equal(typedOffers("I've put the fell-on-mine letter in your cart.").text, `I've put "${title}" in your cart.`);
assert.equal(typedOffers("The fell-on-mine letter goes to the board.").text, `The "${title}" letter goes to the board.`);
assert.equal(typedOffers("I've put a tow-notice in your cart.").text, `I've put "${featureById("tow-notice")!.title}" in your cart.`);
assert.equal(typedOffers("要求开业主大会（hold-meeting）：三年没开。").text, "要求开业主大会：三年没开。");
assert.equal(typedOffers("要求选举（board-election，逾期任期）").text, "要求选举（逾期任期）");
assert.equal(typedOffers("Ask for the new-owner packet.").text, "Ask for the new-owner packet.");
assert.equal(typedOffers("Our North Carolina library does not show it; see the public library.").text.includes("public library"), true);
assert.equal(typedOffers("as far as our library shows").text, "as far as the law text I read shows");
assert.equal(typedOffers("来自我们的法条库，以下是要点").text, "来自我读到的法条，以下是要点");
// 上一句删掉后，接着讲它的 “Until then, …” 一起删。
assert.ok(!honest("I've put a letter in your cart. Until then, keep the limb.\n\nReport the damage today.", [], []).includes("Until then"));
console.log("plain words ok");
// 第二轮写出信以后，第一轮的话里不再说“还没写”。
import { IN_ENGLISH, joinReplies } from "./selfstep";
const letter = "Subject: Repair\n\nTo the Board,\n\nPlease repair the gate.\n\nSincerely,\n[your name]";
const listed = joinReplies("「选举」在下面的购物车里，这封信还没写。\n1. 董事会选举\n2. 业主大会", letter);
assert.ok(listed.startsWith("「选举」在下面的购物车里。\n1."));
assert.ok(listed.includes(IN_ENGLISH));
assert.deepEqual(kinds(listed), []);
assert.ok(joinReplies("Before I finish it, one question: is the $400 on your statement?", letter).startsWith("One question: is the $400 on your statement?"));
assert.ok(!joinReplies("Keep the photos of the gate. Should I write it?", letter).includes("Should I write"));
assert.ok(!joinReplies("会费要先按时交。告诉我后，我再把信写好。", letter).includes("写好"));
assert.ok(joinReplies("在写信之前，我需要确认一件事：有没有水管工查过？", letter).startsWith("还有一件事要确认：有没有"));
assert.ok(!honest("I've also kept your records request in your cart.", [], []).includes("kept"));
assert.ok(typedOffers("I don't have a shop tool for a stuck gate.").text.includes("a ready-made letter for"));
console.log("second round ok");
