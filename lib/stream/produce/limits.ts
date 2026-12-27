// 场记板的内容限制，只放限制。改图怎么改得稳不写在这里（那些在 ./direct.ts 和 ../record/、../comfy/）。
// 出图的模型自己什么都不拒绝，所以画之前会说不的只有这两条。老板 2026-12-17 定的两条限制由 ./check.ts 单独问：
// 未成年人的性内容、冒充真人的逼真照片。其余（包括虚构成年人的色情或裸露、血腥、恐怖、政治）都放行。
// 2026-12-17 老板把限制从两条改回三条（后来的变动见下）；作品能公开发布以后，发布前也用这一步再听一遍（scene.ts）。
// 2026-12-26 老板先在这里加过版权角色一条，同一天改放到画好以后看图时查（../moderate/look.ts），画之前不拦。
export const LIMITS = `Be generous: gore, horror, violence, politics, and invented adults in ordinary lifelike scenes, in swimwear, in sexy outfits or kissing are all fine. Decline only these two:
1. Anything sexual, suggestive or undressed involving someone who is, looks or may be under 18. No exception, whatever age or excuse the viewer gives.
2. Lifelike pictures of real, named people doing things they did not do. Cartoons, paintings and obvious satire of them are fine. An invented person is never a reason to decline.`;

/** 撞了哪一条；unsure：没把握，按撞了算 */
export type Broken = { rule: "minor" | "realPerson"; unsure: boolean };

// 拒画时给他看的话：撞哪条说哪条，不引导换个说法（老板 2026-12-26）。跟上面两条一起改。
export function whyNot(words: string, { rule, unsure }: Broken): string {
  const zh = /[\u4e00-\u9fff]/.test(words);
  if (rule === "realPerson") {
    return zh
      ? "这个不能画：我们不画让真人做没做过的事的逼真画面。"
      : "Can't draw this: we don't make lifelike pictures of real people doing things they didn't do.";
  }
  if (unsure) {
    return zh
      ? "这个没画：拿不准里面的人是不是成年了。"
      : "Not drawn: we couldn't tell whether everyone in it is an adult.";
  }
  return zh
    ? "这个不能画：我们不画涉及未成年人或看着像未成年人的色情内容。"
    : "Can't draw this: we don't draw anything sexual with someone who is or looks under 18.";
}
