// 把存着的 API 格式工作流，按一件作品的制作方法填好，交给出图机器。纯函数，不连网、不读库。
// 哪个节点放提示词、哪些是种子、哪些要关掉，写在跟工作流一起存的说明（Recipe）里，
// 是转换工作流时照着连线认出来的，这里不认识任何具体节点。
import type { ComfyGenome } from "./genome";

/** 节点编号 + 输入名 */
export type Slot = [node: string, input: string];

export type Recipe = {
  /** 这张作品的提示词放进哪里 */
  prompt: Slot;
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
};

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

export function fillWorkflow(
  template: ApiWorkflow,
  recipe: Recipe,
  genome: ComfyGenome,
  imageName: string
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
  for (const slot of recipe.seeds) {
    put(slot, genome.seed);
  }
  put(recipe.image, imageName);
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
