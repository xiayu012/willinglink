import "../../../scripts/fresh-feature-index.mjs";
// 他没说在哪个州：按上网位置猜一个，只到州；按它查了法就照实说一次。
import assert from "node:assert/strict";
import { caseTurn, guessLine } from "./case-file";
import { stateGuess } from "./levers/clues";
import { talk } from "./brain";

const at = (h: Record<string, string>) => new Headers({ "x-forwarded-for": "203.0.113.7", "x-vercel-ip-country": "US", ...h });
(async () => {
  assert.equal(stateGuess(at({ "x-vercel-ip-country-region": "TX", "x-vercel-ip-city": "Austin" }), "Our board ignores us."), "Texas");
  assert.equal(stateGuess(at({ "x-vercel-ip-country-region": "TX" }), "I live in a condo in Ohio."), "");
  assert.equal(stateGuess(at({ "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "ON" }), "Help."), "");
  assert.equal(stateGuess(at({ "x-vercel-ip-country-region": "VA", "x-vercel-waf-source": "vpn" }), "Help."), "");
  assert.equal(stateGuess(at({}), "Help."), "");

  const run = async (state: string | undefined, before?: Parameters<typeof caseTurn>[1], said = "Our board ignores us.") => {
    const asked: string[] = [];
    let n = 0;
    const call = (async (a: { messages: { content?: string }[]; tools: unknown[] }) => {
      asked.push(String(a.messages[0].content));
      const use = (name: string, args: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: `c${n}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] }, usd: 0 });
      if (!a.tools.length) return { message: { role: "assistant", content: "It depends on your documents." }, usd: 0 };
      if (++n === 1 && state) return use("read_law", { state, question: "q", legal_wording: "w" });
      return n < 6 ? use("put_in_file", { who: "an owner", point: "p", facts: ["f"], letter: "NONE: not yet" }) : null;
    }) as never;
    const got = await caseTurn(talk, before, said, said, { channel: "web", bare: true, guess: "Texas" } as never, call);
    return { asked, text: got.reply?.text ?? "", state: got.reply?.state };
  };
  const line = guessLine("Texas", false);
  const looked = await run("Texas");
  assert.ok(looked.asked[0].includes("They are connecting from Texas") && looked.text.includes(line), looked.text);
  // 没按它查法的不说；说过一次的不再说。
  assert.ok(!(await run(undefined)).text.includes(line));
  assert.ok(!(await run("Texas", looked.state)).text.includes(line));
  // 他写了州：照他写的告诉它，不猜。
  const maine = await run("Maine", undefined, "[ME] [Condo] They fined us for a window A/C.");
  assert.ok(maine.asked[0].includes("The state they named: Maine.") && !maine.asked[0].includes("connecting from") && !maine.text.includes("where you are connecting from"), maine.asked[0]);
  assert.ok(guessLine("Texas", true).includes("德克萨斯") || guessLine("Texas", true).includes("得克萨斯") || guessLine("Texas", true).includes("德"));
  console.log("ok: state-guess");
  process.exit(0);
})();
