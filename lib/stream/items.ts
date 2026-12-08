// willinglink.com 竖屏图片信息流的内容条目。
//
// 现在还没有接出图管线，先放占位条目：`imageUrl` 为空时界面画一块渐变色占位。
// 以后 AI 生成的图片入库后，由服务端按同一个形状返回，界面不用改。
//
// 点赞 / 收藏数只显示真实数据：占位阶段一律从 0 开始，不造假数字。

export type StreamItem = {
  id: string;
  /** 竖屏 9:16 图片地址；为空表示占位。 */
  imageUrl: string | null;
  /** 图片的文字描述，给读屏和图片加载失败时用。 */
  alt: string;
  caption: string;
  tags: string[];
  /** 占位渐变（imageUrl 为空时使用）。 */
  placeholder: [string, string];
};

const PLACEHOLDERS: Array<Omit<StreamItem, "id" | "imageUrl">> = [
  {
    alt: "Placeholder for an AI-generated image",
    caption: "Rainy night, neon reflections on the street",
    tags: ["night", "neon", "rain"],
    placeholder: ["#1f1c4d", "#d1497a"],
  },
  {
    alt: "Placeholder for an AI-generated image",
    caption: "A cat that refuses to get off the keyboard",
    tags: ["cat", "desk", "relatable"],
    placeholder: ["#2b5876", "#4e4376"],
  },
  {
    alt: "Placeholder for an AI-generated image",
    caption: "Golden hour on a quiet rooftop",
    tags: ["sunset", "city", "calm"],
    placeholder: ["#f2994a", "#7b2ff7"],
  },
  {
    alt: "Placeholder for an AI-generated image",
    caption: "Breakfast that looks better than it tastes",
    tags: ["food", "morning"],
    placeholder: ["#11998e", "#38ef7d"],
  },
  {
    alt: "Placeholder for an AI-generated image",
    caption: "Snow falling on an empty basketball court",
    tags: ["winter", "street", "quiet"],
    placeholder: ["#355c7d", "#c06c84"],
  },
  {
    alt: "Placeholder for an AI-generated image",
    caption: "When the group chat goes silent",
    tags: ["meme", "mood"],
    placeholder: ["#232526", "#ff6a00"],
  },
];

export function getStreamItems(): StreamItem[] {
  return PLACEHOLDERS.map((item, index) => ({
    ...item,
    id: `placeholder-${index + 1}`,
    imageUrl: null,
  }));
}
