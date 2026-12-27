// 翻招的 20 句小测（2026-12-27）：在有网关钥匙和网站库连接的电脑上跑 `npx tsx scripts/levers-check.ts`。
// 顺手把还没存过的招向量算好存进库。花费远不到一美分。看每句翻回的前几条对不对题、分数多少，再定 find.ts 的 NEAR。
import { findLevers, LEVERS, leverVectors } from "../lib/fretgone/brain/levers/find";

const WANTS = [
  "They never answered my fence application and I want the silence to count as approval",
  "I want to make them hand over the financial records whether they like it or not",
  "The fine was never preceded by a notice or a hearing and I want it thrown out",
  "Stop them from putting a lien on my house over fees I dispute",
  "My payment went to fines first and now they say I am behind on dues",
  "Get the board voted out",
  "Owners want to call a meeting and the board refuses",
  "The HOA will not fix the leak coming into my unit and I want to force the repair",
  "My car was towed from my own spot and I want the money back",
  "I want to install an EV charger and they keep stalling",
  "Someone above the management company who can make them respond",
  "A way around the president who ignores every email",
  "I need a ramp for my disabled parent and they say no",
  "The special assessment was passed without the owners voting",
  "The neighbor runs short term rentals against the rules and the board does nothing",
  "协会一直不回信，我想要一个他们不理就自己吃亏的办法",
  "想绕过董事会，直接找政府部门来管",
  "他们要收我的车位，我想拦住",
  "Get my closing to go through even though they claim I owe a fine",
  "Teach my dog to roll over",
];

async function main() {
  if (!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN)) throw new Error("need AI_GATEWAY_API_KEY");
  const { chars } = await leverVectors(LEVERS);
  console.log(`${LEVERS.length} levers, ${chars} characters newly embedded`);
  for (const want of WANTS) {
    const got = await findLevers(want, { said: "" });
    console.log(`\n# ${want}\n${got.levers.map((l) => `  ${l.score} ${l.id}: ${l.text.slice(0, 90)}`).join("\n") || `  (${got.none})`}`);
  }
  process.exit(0);
}
void main();
