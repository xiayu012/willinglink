// 生产工厂的统一接口。
//
// 核心（2026-12-14 老板定）：刷这个动作本身就有价值。把这份价值结构化地提取出来，拿去生产，
// 生产出来的东西摆在那里，等另一个有同样需要的人刷到。
//
// 结构就是「配方」：一张作品 = 几样「料」拼起来（脸、衣服、配色、构图、画风……）。
// - 每样料有自己的身份（ingredientId），能单独拿出来、和别的料重新组合。
// - 一次判断（停留、点赞、划走）记在这张作品用到的每样料上，这就是结构化提取。
// - 生产 = 把一个人留下价值的料，组合成他还没见过的配方。
//
// 料分哪几类、每类长什么样，由工厂自己决定：程序画图是「背景 / 图形 / 颜色 / 质感」；
// 提示词接口可以是「人物 / 衣服 / 场景 / 画风」的提示词片段；ComfyUI 可以是 LoRA、参考图、节点参数。
// 系统其它部分只认「类 + 料」，换工厂不用改。

export type Rng = () => number;

/** 一份配方：每一类放一样料。 */
export type Recipe = Record<string, unknown>;

export interface Factory<G = unknown> {
  /** 存进库里的工厂标识 */
  id: string;
  /** 料的类别，比如 ["background", "motif", "color", "texture"] */
  kinds: readonly string[];
  /**
   * 可选：只管细节、不算料的类（比如随机种子）。每张都重新随机，不记账，
   * 也不算进「配方身份」——同一组料换个种子，对人来说还是同一个配方。
   */
  detailKinds?: readonly string[];
  /** 把一份工厂输入（作品的原始配方，原样存库）拆成各类料。必须无损：join(split(g)) 等于 g。 */
  split(genome: G): Recipe;
  /** 把各类料拼成工厂能直接生产的输入。 */
  join(recipe: Recipe): G;
  /** 进一样这类的新料（原材料供应）。 */
  freshPart(kind: string, rng: Rng): unknown;
  /**
   * 可选：把一样料稍微改一改（同一件衣服换个颜色、同一个配色调亮一点）。
   * 只当配角，给组合加一点细调；没有也能运转。
   */
  varyPart?(kind: string, part: unknown, rng: Rng): unknown;
  /**
   * 可选：作品落地（有了自己的 id）时，把它身上新出现的、有身份的料登记下来。
   * 比如提示词工厂把这张新画出来的人物登记成一个「角色」，之后别的作品能复用同一个人。
   */
  claim?(genome: G, artifactId: string): G;
  /** 校验从库里或网络上来的输入。 */
  isGenome(value: unknown): value is G;
}

/** 整份随机配方：对照组、冷启动用。 */
export function randomGenome<G>(factory: Factory<G>, rng: Rng): G {
  const recipe: Recipe = {};
  for (const kind of factory.kinds) {
    recipe[kind] = factory.freshPart(kind, rng);
  }
  return factory.join(recipe);
}

/** 稳定序列化：键排序，保证同一样料永远得到同一个身份。 */
function stable(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stable).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** 料的身份：工厂 + 类 + 内容的哈希（两路 FNV-1a，浏览器和服务器算出来一样）。 */
export function ingredientId(factory: string, kind: string, part: unknown) {
  const text = `${factory}|${kind}|${stable(part)}`;
  let h1 = 0x81_1c_9d_c5;
  let h2 = 0x05_0c_5d_1f;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01_00_01_93) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x01_00_01_97) >>> 0;
  }
  return `${kind}:${h1.toString(36)}${h2.toString(36)}`;
}

/** 真正算料的类（去掉只管细节的类）。 */
export function valuedKinds<G>(factory: Factory<G>): string[] {
  const detail = new Set(factory.detailKinds ?? []);
  return factory.kinds.filter((k) => !detail.has(k));
}

/** 一张作品用到的全部料的身份（按 valuedKinds 的顺序）。 */
export function ingredientsOf<G>(factory: Factory<G>, genome: G): string[] {
  const recipe = factory.split(genome);
  return valuedKinds(factory).map((k) =>
    ingredientId(factory.id, k, recipe[k])
  );
}

/** 可复现的随机数（mulberry32），测试和机器人用固定种子。 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d_2b_79_f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
