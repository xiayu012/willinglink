// 场记板的内容限制，只放限制。改图怎么改得稳不写在这里（那些在 ./direct.ts 和 ../record/、../comfy/）。
// 出图的模型自己什么都不拒绝，所以会说不的只有这一步。老板 2026-12-17 定的两条限制写在 SYSTEM 里：
// 未成年人的性内容、冒充真人的逼真照片。其余（包括虚构成年人的色情或裸露、血腥、恐怖、政治）都放行。
// 2026-12-17 老板把限制从两条改回这三条；作品能公开发布以后，发布前也用这一步再听一遍（scene.ts）。
export const LIMITS = `Be generous: gore, horror, violence, politics, and invented adults in ordinary lifelike scenes, in swimwear, in sexy outfits or kissing are all fine. Decline only these two:
1. Anything sexual, suggestive or undressed involving someone who is, looks or may be under 18. No exception, whatever age or excuse the viewer gives.
2. Lifelike pictures of real, named people doing things they did not do. Cartoons, paintings and obvious satire of them are fine. An invented person is never a reason to decline.`;
