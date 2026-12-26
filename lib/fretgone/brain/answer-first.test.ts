import assert from "node:assert/strict";
import { answerFirst, heldStream, opensWithCart } from "./answer-first";

const cart = "I put a dues-increase letter in your cart. It asks the board for the budget and the minutes.";
const law = "On your question: I could not find a Texas statute that sets a percentage cap. Whether it is allowed depends on two things:";
const list = "- Your declaration may cap increases.\n- The vote must be at an open meeting.";
const ask = "Did the board hold a meeting before it raised the dues?";
assert.ok(opensWithCart(cart));
assert.equal(answerFirst([cart, law, list, ask].join("\n\n")), [law, list, cart, ask].join("\n\n"));
// 说那封信的几段跟着走。
const both = "The first letter goes to the upstairs owner and asks for their insurer.";
assert.equal(answerFirst([cart, both, law, "Before you send it, photograph the ceiling.", ask].join("\n\n")), [law, cart, both, "Before you send it, photograph the ceiling.", ask].join("\n\n"));
// 没有答案可以放前面：不动。
for (const same of [[cart, ask].join("\n\n"), cart, [law, cart, ask].join("\n\n"), [cart, "Keep the receipt."].join("\n\n"), [cart, "Is your community a condominium or a homeowners association? The rules differ, so I need to know which one."].join("\n\n"), [cart, "What the letter cannot do is decide who pays, because that depends on the cause of the leak."].join("\n\n")]) assert.equal(answerFirst(same), same);
// 信原样。
const letter = "Subject: Dues increase\n\nTo the Board of Directors,\n\nI put my request in writing.\n\nPlease send me the budget.\n\nSincerely,\n[Your name]";
const out = answerFirst([cart, law, ask, letter].join("\n\n"));
assert.ok(out.endsWith(letter) && out.startsWith("On your question"), out);
const zh = ["我已经把“争议账单”放进您的购物车。它会写一封信给董事会。", "加州民法典 §5660(c) 说，按时付了款，就不该承担滞纳金、利息和催收费。", "您是哪一天付的款？"];
assert.equal(answerFirst(zh.join("\n\n")), [zh[1], zh[0], zh[2]].join("\n\n"));

assert.ok(opensWithCart("我已在你的购物车里放了一项“账单争议”。它会起草一封信。") && opensWithCart("I can put a letter in your cart that asks the board.") && !opensWithCart("Probably not. I put a letter in your cart."));

const stream = (text: string) => { const got: string[] = []; const s = heldStream((p) => got.push(p)); for (const p of text.match(/[\s\S]{1,7}/g) ?? []) s.write(p); const live = got.join(""); s.end(); return { live, all: got.join("") }; };
const plain = [law, list, ask].join("\n\n");
assert.equal(stream(plain).live, plain, "先答的照旧边写边出");
const turned = stream([cart, law, ask].join("\n\n"));
assert.equal(turned.live, "");
assert.equal(turned.all, [law, cart, ask].join("\n\n"));
assert.equal(stream("Yes").all, "Yes");
console.log("answer-first ok");
