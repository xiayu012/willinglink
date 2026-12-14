// 提示词配方工厂：一份配方 = 人物、衣服、场景、画风、光线、镜头各一个词组，拼成一句提示词交给出图模型。
//
// 每个词组就是一样「料」。同一个词组会在很多张图里反复出现（比如「黄色雨衣」），
// 所以一个人的判断能很快在料上积累出价值；组合时就能把他留下的「人物」和他留下的「衣服」放到一起，
// 哪怕这两样从没同框过。种子只管细节，不算料，每张都重新随机，保证不会出两张一样的图。
//
// 「角色」是一样有身份的料：每张图落地时把自己画出来的那个人物登记成一个角色（claim）。
// 之后组合时可以把这个角色（同一张脸、同一个人）配上别的衣服、别的场景——
// 出图时把角色第一次出现的那张图当参考图交给模型，保持是同一个人。
// 角色为空（null）表示「这张画一个新人物」。
//
// 词表追的是现在网上正流行的画面（胶片感、闪光灯直拍、二次元主视觉、黏土定格、等距微缩……），
// 不追求精美。不出现真实人物、品牌和具体作品名；人物都是成年人。

import type { Factory, Rng } from "./factory";

const VOCAB = {
  subject: [
    "a young woman with a silver bob haircut",
    "a tall man with a shaved head and freckles",
    "an elderly grandmother with laugh lines",
    "a fluffy orange cat",
    "a corgi with a big grin",
    "a small friendly robot",
    "a skateboarder with messy curly hair",
    "a ballet dancer mid-spin",
    "an astronaut with a scratched visor",
    "a street food vendor",
    "a fox spirit with nine tails",
    "a knight in battered armor",
    "a chef tasting from a wooden spoon",
    "identical twin sisters",
    "a DJ wearing headphones",
    "a fisherman with a weathered face",
    "a girl with pink braids and glasses",
    "a man with a long black ponytail",
    "a black cat with yellow eyes",
    "a tiny dragon",
  ],
  outfit: [
    "wearing an oversized vintage denim jacket",
    "wearing a red silk qipao",
    "wearing a chunky cream knit sweater",
    "wearing black techwear with straps and buckles",
    "wearing a flowing white linen dress",
    "wearing a worn leather biker jacket",
    "wearing a yellow raincoat",
    "wearing a 90s tracksuit",
    "wearing a tailored grey suit",
    "wearing a sequin evening gown",
    "wearing hanfu with embroidered sleeves",
    "wearing a hoodie and cargo pants",
    "wearing a puffer jacket in neon green",
    "wearing a cowboy hat and fringe vest",
    "wearing pajamas with a cartoon print",
    "wearing a kimono-inspired robe",
  ],
  scene: [
    "in a rainy neon alley at night",
    "in a sunflower field",
    "among sunken underwater ruins",
    "inside a convenience store at 3am",
    "on an empty desert highway",
    "in a snowy mountain cabin",
    "in a retro arcade",
    "in a library with towering shelves",
    "on a rooftop over the city",
    "inside a late-night subway car",
    "on a floating island in the sky",
    "in a laundromat",
    "in a bamboo forest",
    "on an old street with hanging lanterns",
    "on a beach with gentle waves",
    "by a space station window overlooking Earth",
    "in a cozy cluttered bedroom",
    "at a night market",
  ],
  style: [
    "35mm film photo with grain",
    "Y2K digital camera snapshot with direct flash",
    "anime key visual",
    "claymation stop-motion still",
    "isometric miniature diorama",
    "vaporwave aesthetic",
    "cozy lo-fi illustration",
    "stylized 3D animated film render",
    "watercolor storybook illustration",
    "cyberpunk concept art",
    "dreamy cinematic still",
    "pixel art",
    "ukiyo-e woodblock print",
    "editorial fashion photography",
    "children's crayon drawing",
    "oil painting with thick brushstrokes",
  ],
  light: [
    "golden hour light",
    "pink and blue neon glow",
    "soft overcast light",
    "harsh on-camera flash",
    "warm candlelight",
    "cold moonlight",
    "god rays through haze",
    "backlit silhouette",
    "soft studio light",
    "flickering fluorescent light",
  ],
  camera: [
    "close-up portrait",
    "wide shot",
    "low angle",
    "top-down view",
    "over-the-shoulder shot",
    "fisheye lens",
    "medium shot",
    "tilted dutch angle",
    "full-body shot",
    "extreme close-up on the eyes",
  ],
} as const;

type VocabKind = keyof typeof VOCAB;
const KINDS = [
  ...(Object.keys(VOCAB) as VocabKind[]),
  "character",
  "seed",
] as const;

/** 一个角色：第一次画出他的那张作品，和那张的人物词组（复用时人物词组跟着角色走）。 */
export type Character = { from: string; subject: string };

export type PromptGenome = Record<VocabKind, string> & {
  /** 没有 = 旧作品（角色功能之前出的图）；null = 画一个新人物，落地时登记成自己的角色 */
  character?: Character | null;
  seed: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function isCharacter(value: unknown): value is Character {
  if (!value || typeof value !== "object") {
    return false;
  }
  const c = value as Record<string, unknown>;
  return (
    typeof c.from === "string" &&
    UUID.test(c.from) &&
    (VOCAB.subject as readonly string[]).includes(c.subject as string)
  );
}

export function isPromptGenome(value: unknown): value is PromptGenome {
  if (!value || typeof value !== "object") {
    return false;
  }
  const g = value as Record<string, unknown>;
  return (
    (Object.keys(VOCAB) as VocabKind[]).every((k) =>
      (VOCAB[k] as readonly string[]).includes(g[k] as string)
    ) &&
    typeof g.seed === "number" &&
    Number.isInteger(g.seed) &&
    (g.character === undefined ||
      g.character === null ||
      isCharacter(g.character))
  );
}

/**
 * 拼成交给出图模型的提示词。withReference = 这次附了角色的参考图（同一个人物换衣服换场景）。
 */
export function promptText(g: PromptGenome, withReference = false): string {
  if (withReference) {
    // 编辑类模型拿到参考图默认只做小改动（实测 12-14：只换了衣服颜色，场景画风全没变）。
    // 所以明说：参考图只用来认人，其余整张重画。
    return `The reference image is a close-up crop of a character (${g.subject}). Keep only who they are: same face, same hair, same identity. Draw a completely new full picture, not an edit: ${g.style}. The character is ${g.outfit}, ${g.scene}. New pose, new background, new composition, nothing else kept from the reference. ${g.camera}, ${g.light}. Vertical 9:16 composition.`;
  }
  return `${g.style}. ${g.subject} ${g.outfit}, ${g.scene}. ${g.camera}, ${g.light}. Vertical 9:16 composition.`;
}

/** 这张要不要借用一个已有角色的长相：借的就是角色第一次出现的那张图。 */
export function referenceOf(g: PromptGenome, selfId: string): string | null {
  const from = g.character?.from;
  return from && from !== selfId ? from : null;
}

export const promptFactory: Factory<PromptGenome> = {
  id: "prompt-v1",
  kinds: KINDS,
  detailKinds: ["seed"],

  split(genome) {
    const recipe: Record<string, unknown> = {};
    for (const kind of KINDS) {
      recipe[kind] = genome[kind] ?? null;
    }
    return recipe;
  },

  join(recipe) {
    const genome: Record<string, unknown> = {};
    for (const kind of KINDS) {
      genome[kind] = recipe[kind];
    }
    // 借用一个角色，人物词组就跟着角色走（同一个人不会一会儿是龙一会儿是渔夫）。
    const character = recipe.character;
    if (isCharacter(character)) {
      genome.subject = character.subject;
    } else {
      genome.character = null;
    }
    return genome as PromptGenome;
  },

  claim(genome, artifactId) {
    if (genome.character) {
      return genome;
    }
    return {
      ...genome,
      character: { from: artifactId, subject: genome.subject },
    };
  },

  freshPart(kind, rng: Rng) {
    if (kind === "seed") {
      return Math.floor(rng() * 2 ** 31);
    }
    if (kind === "character") {
      return null;
    }
    const list = VOCAB[kind as VocabKind];
    return list[Math.floor(rng() * list.length)];
  },

  isGenome(value): value is PromptGenome {
    return isPromptGenome(value);
  },
};
