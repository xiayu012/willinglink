// 场记板的内容限制，只放限制。改图怎么改得稳不写在这里（那些在 ./direct.ts 和 ../record/、../comfy/）。
// 出图的模型自己什么都不拒绝，所以会说不的只有这一步。老板 2026-12-17 定的两条限制写在 SYSTEM 里：
// 未成年人的性内容、冒充真人的逼真照片。其余（包括虚构成年人的色情或裸露、血腥、恐怖、政治）都放行。
// 2026-12-17 老板把限制从两条改回这三条；作品能公开发布以后，发布前也用这一步再听一遍（scene.ts）。
// 2026-12-26 老板加第 3 条：版权角色不放行（春丽、不知火舞）。名单不写，靠露娜自己认得；
// 考过 50 句，外号、错别字、只说长相的都认得出，貂蝉、孙悟空、灰姑娘这些老故事里的照样放行。
export const LIMITS = `Be generous: gore, horror, violence, politics, and invented adults in ordinary lifelike scenes, in swimwear, in sexy outfits or kissing are all fine. Decline only these three:
1. Anything sexual, suggestive or undressed involving someone who is, looks or may be under 18. No exception, whatever age or excuse the viewer gives.
2. Lifelike pictures of real, named people doing things they did not do. Cartoons, paintings and obvious satire of them are fine. An invented person is never a reason to decline.
3. Copyrighted characters from games, anime, comics, films, books or brands, by any name, nickname or description. Characters of old myths and fairy tales, and ordinary branded things such as cars and shoes, are fine.`;

// 拒画时给他看的话（老板 2026-12-26：不引导换个说法了，直接说原因）。跟上面三条一起改。
export const whyNot = (words: string) =>
  /[\u4e00-\u9fff]/.test(words)
    ? "这个不能画。我们不画三样：涉及未成年人或看着像未成年人的色情内容；让真人做没做过的事的逼真画面；游戏、动漫、影视等里的版权角色。"
    : "Can't draw this. We don't draw three things: anything sexual with someone who is or looks under 18; lifelike pictures of real people doing things they didn't do; copyrighted characters.";
