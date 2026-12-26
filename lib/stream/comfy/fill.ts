// 把存着的 API 格式工作流，按一件作品的制作方法填好，交给出图机器。纯函数，不连网、不读库。
// 哪个节点放提示词、哪些是种子、哪些要关掉，写在跟工作流一起存的说明（Recipe）里，
// 是转换工作流时照着连线认出来的，这里不认识任何具体节点。
import type { Spot, SpotHow } from "../record/format";
import { steps, tagsOf, thing } from "../record/spots";
import type { ComfyGenome, Dial } from "./genome";

/** 节点编号 + 输入名 */
export type Slot = [node: string, input: string];

export type Recipe = {
  /** 这张作品的提示词放进哪里 */
  prompt: Slot;
  /** 反向提示词放进哪里（LCNegative 节点）。作品带了反向词才用，接在原来的后面 */
  negative?: Slot;
  /** 每次都写在提示词最前面的几个词（有的底层模型靠它们出好画质）。不记进作品的提示词 */
  lead?: string;
  /** 种子放进哪些地方 */
  seeds: Slot[];
  /** 定尺寸用的那张图放进哪里（交一张空白图，名字由这里定） */
  image: Slot;
  /** 每次都要这样设的开关（比如不要中途停下等人看、看图写提示词那一段的输出换成空的） */
  set?: [node: string, input: string, value: unknown][];
  /** 每次都不跑的节点（看图写提示词、提示音之类）。依赖它们的节点一起去掉 */
  drop?: string[];
  /** 每个旋钮的每一档，把哪些节点的哪个输入设成多少。档位写成 "-2"、"1" 这样 */
  dials?: Partial<
    Record<
      Dial,
      Record<string, [node: string, input: string, value: unknown][]>
    >
  >;
  /** 原来的工作流里没有、拧了旋钮才接在最后的节点（调明暗、冷暖）。没拧到就不接，图和原来一模一样 */
  tail?: {
    into: Slot;
    nodes: {
      id: string;
      class_type: string;
      inputs: Record<string, unknown>;
    }[];
  };
  /**
   * 放大、精修之前的底稿：每次都存一份，接着改时从它开始画，不用从头重画。
   * 交给放大那一步的口就是 spot.into。
   */
  draft?: {
    /** 存底稿的节点。"@image" 是那张图，"@file" 是文件名 */
    save: Node;
    /** 读上一张底稿的节点。"@file" 是文件名 */
    load: Node;
    /** 从底稿开始画时要拔掉的线：不拔的话，画底子的大模型会白装一遍 */
    cut?: Slot[];
  };
  /** 局部重画怎么做。做法整段存在这里，调做法不用改代码 */
  spot?: {
    /** 从哪张图开始改（修完脸的那张），改完交给谁 */
    from: [node: string, output: number];
    into: Slot;
    /** 那一步时图有多大 */
    size: [width: number, height: number];
    /** 每种改法各用哪一小段工作流 */
    parts: Record<Exclude<SpotHow, "area" | "add">, PartFlow> & {
      area?: PartFlow;
      add?: PartFlow;
    };
    /** 听一整句话改图的模型（FireRed）。有它、那一条又写了 ask，就不用上面几种 */
    edit?: {
      /** 每一条各接一遍的节点。"@ask" 是那句话，框和羽化的数字同下 */
      part: PartFlow;
      /** 整张都换（变晚上）时用的，不按框贴回 */
      all: PartFlow;
      /** 模型只装一次，几条共用。编号和大工作流里的不能重 */
      nodes: Record<string, Node>;
    };
  };
};

/**
 * 一小段工作流。"@image" 是裁下来的那块，"@find"、"@draw" 是找什么、画成什么（可以夹在一句话里），
 * "@others" 是只要一个时的反向词，
 * "@left"、"@top"、"@width"、"@height" 是框在那块图里的位置和大小（整个框重画时用），
 * "@grow" 是找到的形状往外放多少，
 * 连到 ["@名字", 0] 是这一小段自己的节点，连到别的编号是大工作流里的节点。改好的图从 "@out" 的 0 号口出来。
 */
export type PartFlow = Record<string, Node>;

type Node = { class_type: string; inputs: Record<string, unknown> };
export type ApiWorkflow = Record<string, Node>;

const isLink = (v: unknown): v is [string, number] =>
  Array.isArray(v) &&
  v.length === 2 &&
  typeof v[0] === "string" &&
  typeof v[1] === "number";

/** 模型文件名：工作流在 Windows 上做的，子文件夹用的是反斜杠，机器上是斜杠。 */
const MODEL_FILE = /\.(safetensors|ckpt|pt|pth|bin|gguf|onnx|sft)$/i;
function slashes(value: unknown): unknown {
  if (typeof value === "string") {
    if (MODEL_FILE.test(value)) {
      return value.replaceAll("\\", "/");
    }
    // 有的节点把模型清单存成一段 JSON 字符串
    if (value.startsWith("[") && value.includes("\\\\")) {
      try {
        return JSON.stringify(slashes(JSON.parse(value)));
      } catch {
        return value;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return isLink(value) ? value : value.map(slashes);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, slashes(v)])
    );
  }
  return value;
}

/**
 * 整个框重画时，那样东西本身的词说重一点，最后两个是背景、不加重。
 * 2026-12-24 试画：不加重，画出来只有背景，人没了；整栋房子也只冒一点火。
 */
export const strong = (
  draw: string,
  skip: (tag: string) => boolean = () => false
) => {
  const tags = tagsOf(draw);
  const cut = Math.max(1, tags.length - 2);
  // 第一个词就是要画的那样东西，永远留着
  const keep = (t: string, i: number) => i === 0 || !skip(t);
  const main = tags.slice(0, cut).filter(keep);
  const back = tags.slice(cut).filter((t) => !skip(t));
  return [`(${main.join(", ")}:1.3)`, ...back].join(", ");
};

/**
 * 加新东西的框压到以前改过的一点边：往回缩一点让开。压得多就是有意的（给他戴帽子），不管。
 * 底边不往上缩：东西是落在底边上的（躺在路上的人被抬到半空，画没了，2026-12-24 试画）。
 */
const YIELD = 0.6;
export function aside(given: Spot["box"], taken: Spot["box"][]): Spot["box"] {
  let box = given;
  for (const old of taken) {
    const [l, t, r, b] = box;
    if (!(l < old[2] && old[0] < r && t < old[3] && old[1] < b)) {
      continue;
    }
    const options: Spot["box"][] = [
      [old[2], t, r, b],
      [l, t, old[0], b],
      [l, old[3], r, b],
    ];
    const size = (x: Spot["box"]) =>
      Math.max(0, x[2] - x[0]) * Math.max(0, x[3] - x[1]);
    const best = options.sort((x, y) => size(y) - size(x))[0];
    if (size(best) >= size(box) * YIELD) {
      box = best;
    }
  }
  return box;
}

/**
 * 加新东西时，词里提到的、以前改过的别的东西不要再说：
 * “河边站个人看着着火的小屋”，说了小屋就会在人旁边再长出一栋（2026-12-24 试画）。
 */
export function already(spot: Spot, before: Spot[]) {
  const old = new Set(
    before.flatMap((s) => [s.find, ...tagsOf(s.draw).slice(0, -2)]).map(thing)
  );
  // 挪动以前加的那样东西，它自己的词要留着
  old.delete(thing(spot.find));
  // 只描述样子和姿势的词，两样东西都会用到
  for (const plain of [
    "solo",
    "body",
    "focus",
    "midair",
    "standing",
    "sitting",
  ]) {
    old.delete(plain);
  }
  return (tag: string) => old.has(thing(tag));
}

/** 说了只要一个（solo）：反向词里写上“好几个”。不写，一只猫会画成两只，一个人会画成三个（2026-12-24 试画） */
const OTHERS =
  "(multiple people, group, crowd, 2girls, 2boys, 2others, multiple animals, pair, duplicate:1.3), ";
const others = (draw: string) => (/\bsolo\b/i.test(draw) ? OTHERS : "");

/**
 * 整个框重画：给的框总是偏小，火和人放不下。放大这么多倍，每边至少占整张这么多（同一天试的）。
 * 高度只往上长：火和烟往上走，往下长会把房子画到下面的水里。
 */
const AREA_GROW = 1.3;
const AREA_MIN = 0.24;
export function roomy(
  given: Spot["box"],
  /** 以前改过的那几块 */
  taken: Spot["box"][] = []
): Spot["box"] {
  const [l, t, r, b] = given;
  const wide = Math.min(1, Math.max(AREA_MIN, (r - l) * AREA_GROW));
  const tall = Math.min(1, Math.max(AREA_MIN, (b - t) * AREA_GROW));
  const left = Math.max(0, Math.min(1 - wide, (l + r - wide) / 2));
  const top = Math.max(0, b - tall);
  const box: Spot["box"] = [left, top, left + wide, top + tall];
  const meet = (x: Spot["box"], y: Spot["box"]) =>
    x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3];
  // 放大时别盖到以前改过的东西（加一只猫，把上面悬着的人抹掉了，2026-12-24）：撞上哪边就退回到哪边。
  // 给的框自己就压着它的，是有意的，不管。
  for (const old of taken) {
    if (!meet(box, old) || meet(given, old)) {
      continue;
    }
    if (old[3] <= t) {
      box[1] = old[3];
    } else if (old[1] >= b) {
      box[3] = old[1];
    } else if (old[2] <= l) {
      box[0] = old[2];
    } else {
      box[2] = old[0];
    }
  }
  return box;
}

/**
 * 换掉一样东西时，找到的形状往外放多少。原来一律放 36，路中间那个小小的人只换大衣，
 * 连头和手也一起盖掉重画了（2026-12-24 试画），所以小东西少放一点。
 */
const GROW = 36;
export const grow = (width: number, height: number) =>
  Math.max(4, Math.min(GROW, Math.round(Math.min(width, height) * 0.12)));

/**
 * 给的框不会刚刚好，四边各多留这么多。拿掉、换掉的少留一点：
 * 留多了会把旁边同类的东西也圈进来（换掉小屋，把旁边大屋的门廊也拆了，2026-12-24 试画）。
 */
const SPOT_MARGIN = 0.06;
const REPLACE_MARGIN = 0.03;

/**
 * 局部重画：照框裁一块下来，在里面按文字找到那样东西重画，再贴回原处。
 * 先裁再找，所以“左边那棵树”不会把右边的也改了。找不到就原样贴回去。
 */
function redraw(
  flow: ApiWorkflow,
  plan: NonNullable<Recipe["spot"]>,
  list: Spot[],
  /** 从底稿开始：图在哪、前几步已经做完了 */
  base?: { image: [string, number]; done: number }
) {
  const spots = steps(list);
  const into = flow[plan.into[0]];
  if (!(flow[plan.from[0]] && into)) {
    throw new Error("workflow has no place to redraw a part");
  }
  const [width, height] = plan.size;
  const done = base?.done ?? 0;
  let image = base?.image ?? plan.from;
  const { edit } = plan;
  if (edit && spots.slice(done).some((s) => s.ask)) {
    for (const [name, node] of Object.entries(edit.nodes)) {
      if (flow[name]) {
        throw new Error(`workflow already has a node ${name}`);
      }
      flow[name] = structuredClone(node);
    }
  }
  spots.forEach((spot, i) => {
    if (i < done) {
      return;
    }
    const at = (n: number, size: number) =>
      Math.round((Math.max(0, Math.min(1, n)) * size) / 8) * 8;
    const margin = spot.how === "replace" ? REPLACE_MARGIN : SPOT_MARGIN;
    const x = at(spot.box[0] - margin, width);
    const y = at(spot.box[1] - margin, height);
    const id = (what: string) => `spot${i}-${what}`;
    // 整个框重画：交整张图，画的时候看得见四周，光线和大小才接得上。别的改法只交裁下来的那块。
    const asked = edit && spot.ask ? edit : null;
    const whole = asked !== null || spot.how === "area" || spot.how === "add";
    const earlier = spots.slice(0, i).filter((s) => !s.light);
    const taken = earlier.map((s) => s.box);
    // 交给它的用不着框：它自己认得改哪里，改完只贴回真变了的地方（edit-node/changed.py）
    const area = roomy(
      spot.how === "add" ? aside(spot.box, taken) : spot.box,
      taken
    );
    const left = at(area[0], width);
    const top = at(area[1], height);
    const box: Record<string, number> = {
      "@left": left,
      "@top": top,
      "@width": Math.max(64, at(area[2], width) - left),
      "@height": Math.max(64, at(area[3], height) - top),
      "@grow": grow(
        (spot.box[2] - spot.box[0]) * width,
        (spot.box[3] - spot.box[1]) * height
      ),
    };
    const part = asked
      ? asked[spot.light ? "all" : "part"]
      : plan.parts[spot.how];
    if (!part) {
      throw new Error(`workflow cannot redraw by ${spot.how}`);
    }
    const before = image;
    if (!whole) {
      flow[id("crop")] = {
        class_type: "ImageCrop",
        inputs: {
          image,
          x,
          y,
          width: Math.max(64, at(spot.box[2] + margin, width) - x),
          height: Math.max(64, at(spot.box[3] + margin, height) - y),
        },
      };
    }
    // 逗号、冒号在找东西的节点里另有意思
    const find = spot.find.replace(/[,:\n]+/g, " ").trim();
    const old =
      spot.how === "add" ? already(spot, earlier) : undefined;
    // “solo” 是画人的词：沉船剩一根 “wooden pole, solo”，海里画出一个人（2026-12-24 试画两次）。
    // 画东西时不写进正向词；画人和动物照旧写，不写一只猫会画成两只（同一天）。
    const living = /\b(1girl|1boy|1other|animal focus)\b/i.test(spot.draw);
    const skip = (tag: string) =>
      (!living && tag.toLowerCase() === "solo") || (old?.(tag) ?? false);
    // 原地变样的东西先说它现在是什么（清单里第一个词）：只说火，小屋会整个没了，剩一堆篝火（2026-12-24 试画）
    const said = whole
      ? `${spot.how === "area" ? `(${tagsOf(spot.draw)[0]}:1.4), ` : ""}${strong(spot.draw, skip)}`
      : spot.draw;
    const filled = (value: unknown): unknown => {
      if (value === "@image") {
        return whole ? before : [id("crop"), 0];
      }
      if (typeof value === "string" && Object.hasOwn(box, value)) {
        return box[value];
      }
      if (isLink(value)) {
        return value[0].startsWith("@")
          ? [id(value[0].slice(1)), value[1]]
          : value;
      }
      return typeof value === "string"
        ? value
            .replace("@find", () => find)
            .replace("@others", () => (whole ? others(spot.draw) : ""))
            .replace("@draw", () => said)
            .replace("@ask", () => spot.ask ?? "")
        : value;
    };
    for (const [name, node] of Object.entries(part)) {
      flow[id(name.slice(1))] = {
        class_type: node.class_type,
        inputs: Object.fromEntries(
          Object.entries(node.inputs).map(([k, v]) => [k, filled(v)])
        ),
      };
    }
    if (whole) {
      image = [id("out"), 0];
      return;
    }
    flow[id("paste")] = {
      class_type: "ImageCompositeMasked",
      inputs: {
        destination: image,
        source: [id("out"), 0],
        x,
        y,
        resize_source: false,
      },
    };
    image = [id("paste"), 0];
  });
  into.inputs[plan.into[1]] = image;
}

/** 底稿存成的文件名，收图时靠它认出哪张是底稿 */
export const DRAFT_FILE = "stream-draft";

/** 把节点里的记号换成真东西 */
const named = (node: Node, words: Record<string, unknown>): Node => ({
  class_type: node.class_type,
  inputs: Object.fromEntries(
    Object.entries(node.inputs).map(([k, v]) => [
      k,
      typeof v === "string" && Object.hasOwn(words, v) ? words[v] : v,
    ])
  ),
});

export function fillWorkflow(
  template: ApiWorkflow,
  recipe: Recipe,
  genome: ComfyGenome,
  imageName: string,
  /** 上一张的底稿叫什么。不给就从头画 */
  draftName?: string
): ApiWorkflow {
  const flow = slashes(structuredClone(template)) as ApiWorkflow;
  const put = ([node, input]: Slot, value: unknown) => {
    const target = flow[node];
    if (!target) {
      throw new Error(`workflow has no node ${node}`);
    }
    target.inputs[input] = value;
  };
  for (const [node, input, value] of recipe.set ?? []) {
    put([node, input], value);
  }
  put(recipe.prompt, `${recipe.lead ?? ""}${genome.prompt}`);
  if (recipe.negative && genome.negative?.trim()) {
    const [node, input] = recipe.negative;
    const before = flow[node]?.inputs[input];
    put(
      recipe.negative,
      !genome.replaceNegative && typeof before === "string" && before.trim()
        ? `${before.trim()}, ${genome.negative.trim()}`
        : genome.negative.trim()
    );
  }
  for (const slot of recipe.seeds) {
    put(slot, genome.seed);
  }
  put(recipe.image, imageName);
  const turned = Object.entries(genome.dials ?? {}).flatMap(
    ([dial, level]) => recipe.dials?.[dial as Dial]?.[String(level)] ?? []
  );
  if (recipe.tail) {
    const { into, nodes } = recipe.tail;
    for (const { id, class_type, inputs } of nodes) {
      if (turned.some(([node]) => node === id)) {
        flow[id] = {
          class_type,
          inputs: { ...inputs, image: flow[into[0]].inputs[into[1]] },
        };
        put(into, [id, 0]);
      }
    }
  }
  for (const [node, input, value] of turned) {
    put([node, input], value);
  }
  const { draft, spot } = recipe;
  const from = draft && draftName && genome.base ? genome.base : null;
  if (draft && from) {
    flow["draft-in"] = named(draft.load, { "@file": draftName });
    for (const [node, input] of draft.cut ?? []) {
      delete flow[node]?.inputs[input];
    }
  }
  if (spot && (from || genome.spots?.length)) {
    redraw(
      flow,
      spot,
      genome.spots ?? [],
      from ? { image: ["draft-in", 0], done: from.done } : undefined
    );
  }
  if (draft && spot) {
    flow["draft-out"] = named(draft.save, {
      "@file": DRAFT_FILE,
      "@image": flow[spot.into[0]].inputs[spot.into[1]],
    });
  }
  // 去掉不跑的节点，再去掉只能靠它们才跑得起来的节点。
  const gone = new Set(recipe.drop ?? []);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, node] of Object.entries(flow)) {
      if (
        !gone.has(id) &&
        Object.values(node.inputs).some((v) => isLink(v) && gone.has(v[0]))
      ) {
        gone.add(id);
        changed = true;
      }
    }
  }
  for (const id of gone) {
    delete flow[id];
  }
  // 提示词、种子、图要放的地方被连带去掉了，说明说明书写错了，宁可不跑。
  for (const [node] of [recipe.prompt, recipe.image, ...recipe.seeds]) {
    if (!flow[node]) {
      throw new Error(`node ${node} was dropped`);
    }
  }
  return flow;
}
