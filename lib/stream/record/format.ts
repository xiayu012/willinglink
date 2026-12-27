// 通用生产记录：一件作品是怎么做出来的，写成一份能自我说明的配料单（老板 2026-12-16 同意的方案）。
// 图片、视频、将来的电影都用这一种格式；新工厂只登记自己的工作流（workflows.ts），不改这里。
// 只如实标注，不评判：里面没有分数、没有好坏。

export const RECORD_VERSION = 1;

export type Ingredient = {
  /** 种类：prompt、seed、slot、source-image……将来的 skeleton、depth-video 也只是一个新名字 */
  kind: string;
  /** 身份：同样的东西永远是同一个编号 */
  id: string;
  /** 它占多少分量，没写就是 1 */
  weight?: number;
  /** 小东西直接写在这里 */
  value?: unknown;
  /** 大东西（图、动作文件、视频）只写在哪里，比如 work:<作品编号> */
  ref?: string;
  /** 大东西的内容指纹。work: 开头的不用写：作品画好就不再变，编号就认得准 */
  hash?: string;
};

/** 一个阶段和它的配料。哪些料在一起、在哪个阶段，顺序都原样留着。 */
export type Stage = { name: string; ingredients: Ingredient[] };

/** 怎么来的：凭空新画、留下一张后的变体、照一句话改的、照一句话新画的 */
export const ORIGINS = [
  "fresh",
  "keep-variant",
  "language-edit",
  "language-new",
] as const;
export type Origin = (typeof ORIGINS)[number];

export type ProductionRecord = {
  v: typeof RECORD_VERSION;
  /** 哪种工厂：image、video、film…… */
  factory: string;
  /** 哪条工作流 */
  workflow: string;
  stages: Stage[];
  origin: Origin;
  /** 父作品，work:<作品编号>；只能有一个 */
  parent: string | null;
  /** 被什么动作引出来的。用户的原话不写在这里，只写去哪里找 */
  cause?: { type: string; ref?: string };
  /** 只有早期的旧作品有：当时还混进来的另外几张 */
  alsoFrom?: string[];
};

/** 画法：写实（照片感）或动画 */
export type Style = "photo" | "anime";

export const SPOT_HOW = ["fix", "change", "replace", "area", "add"] as const;
export type SpotHow = (typeof SPOT_HOW)[number];

/** 一小块：在框里按文字找到那样东西，只重画它，别处一点不动。area、add 不找东西，整个框都重画。 */
export type Spot = {
  /** 找什么（英文，一样东西） */
  find: string;
  /** 重画成什么；拿掉一样东西就写那里该看见什么 */
  draw: string;
  /** 大概在哪：左、上、右、下，占整张的比例 0 到 1 */
  box: [number, number, number, number];
  /** 改多大：修好画坏的；同一样东西换颜色、材质；拿掉或换成别的；
   * area 原有的东西变了样、会漫出原来轮廓的（整栋房子着火）：整个框重画，还照着原来的样子；
   * add 往画里添一样东西、或原有的东西换了姿势位置：整个框重画，放开手画 */
  how: SpotHow;
  /** 改完以后整张画面的一句整话，谁对谁做什么都在里面。给听得懂整句话的模型（jimmy 2026-12-27：改图也用新模型） */
  scene?: string;
  /** 加进来的东西后来只换了衣服、颜色：人还是那个人，加完以后在它身上再改这一下 */
  look?: Pick<Spot, "find" | "draw" | "box"> & { how: "change" | "replace" };
  /** 整张换时间时的一块（天、树、路）：整张里找到它、照原轮廓刷。排在清单最前，整组一起换 */
  light?: true;
  /** 只有 2026-12-26 改图模型还在用时改的那几张作品才有：当时说给它听的一整句话。现在不再写 */
  ask?: string;
  /** 同一批作品才有：后来又变成别的样子了，不再算“现在有的东西” */
  past?: true;
};

/** 整张换时间：新的光线用词，和画面里要刷的几大块 */
export type Light = { words: string; parts: string[] };

/** 为什么要改一张作品：有人留下了它（要几张变体），或者有人对着它说了一句话。 */
export type Intent =
  | { type: "keep"; count: number }
  | {
      type: "language";
      /** 改好的、交给机器的那句话 */
      words: string;
      /** 改完以后的画面是什么样 */
      picture: string;
      /** 他嘴上明说了要哪种画法才有。没说就是 null，沿用这张图自己的 */
      style?: Style | null;
      /** 他对这一张不满意，又没说要改什么：换个种子重画 */
      again?: boolean;
      /** 整张的程度：旋钮名 → 要拧到的档（-3 到 3，0 是原样）。只有认得旋钮的工厂会理 */
      dials?: Record<string, number>;
      /** 只重画一小块 */
      spot?: Spot | null;
      /** 整张换时间（变成晚上） */
      light?: Light | null;
      /** 这一小块是清单上第几样改过的东西（从 1 数）；null 是清单上没有的 */
      of?: number | null;
    };

export type Made = {
  bytes: Uint8Array;
  mime: string;
  /** 放大、精修之前的底稿。下次接着改这一张就从它开始，不用从头重画 */
  draft?: { bytes: Uint8Array; mime: string };
};

/** 生产入口：一份配方交给谁做、怎么拿回来。submit 和 make 二选一。 */
export type Maker = {
  /** 密钥这些配好了没有；没配好就一件也不排 */
  ready: () => boolean;
  /** 一天最多做多少件 */
  dailyCap: () => number;
  /** 同时在做的上限 */
  inflight: () => number | Promise<number>;
  /** 现在派出去的单子在哪种卡上画（记下来算真实价钱和速度） */
  gpu?: () => Promise<string | null>;
  /** 这份配方它做不做得了 */
  accepts: (genome: unknown) => boolean;
  /** 交出去就走，做好了对方回调 webhook。返回对方的任务号 */
  submit?: (genomes: unknown[], webhook: string) => Promise<string>;
  /** 一次交几件 */
  batch?: () => number;
  /** 投出去多久没回音算丢了、放回重投；不写就是 6 分钟。开机慢的工厂要写长一点，免得同一件重复花钱 */
  lostSeconds?: () => number;
  /** 回调带来的结果，按交出去的顺序拆成一件一件；做坏了的是 null */
  collect?: (output: unknown, genomes: unknown[]) => (Made | null)[];
  /** 不用等的：当场做好 */
  make?: (genome: unknown) => Promise<Made>;
};

/** 交不出去。402 = 余额不够；这时单子不算失败，放回队列等恢复。 */
export class SubmitError extends Error {
  status: number;
  constructor(status: number) {
    super(`submit ${status}`);
    this.status = status;
  }
}

export const workRef = (id: string) => `work:${id}`;

const filled = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0;

function isIngredient(value: unknown): value is Ingredient {
  const i = value as Ingredient | null;
  return (
    typeof i === "object" &&
    i !== null &&
    filled(i.kind) &&
    filled(i.id) &&
    (i.weight === undefined || Number.isFinite(i.weight)) &&
    (i.value !== undefined || filled(i.ref))
  );
}

function isV1(r: ProductionRecord): boolean {
  return (
    filled(r.factory) &&
    filled(r.workflow) &&
    ORIGINS.includes(r.origin) &&
    (r.parent === null || filled(r.parent)) &&
    Array.isArray(r.stages) &&
    r.stages.length > 0 &&
    r.stages.every(
      (s) =>
        filled(s?.name) &&
        Array.isArray(s.ingredients) &&
        s.ingredients.every(isIngredient)
    )
  );
}

/**
 * 从库里读一份记录。以后改了格式，就在这里把旧版本换算成新版本，存着的旧记录不用动。
 * 不认识的版本或坏掉的返回 null。
 */
export function readRecord(value: unknown): ProductionRecord | null {
  const r = value as ProductionRecord | null;
  if (typeof r !== "object" || r === null) {
    return null;
  }
  return r.v === 1 && isV1(r) ? r : null;
}
