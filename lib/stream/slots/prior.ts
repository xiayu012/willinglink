// 全世界的判断：DiffusionDB 200 万次真人出图记录里留下的“这句料值得”的痕迹，当料的底分。
// 只读生产记录，不看图、不起名字、不是谁定的好看标准：
// - 一句提示词被作者在不同时间反复画（sessions）、被别人原样拿去画（users），说明画出来的东西被留下了；
// - 一样料被多少个不同的人写进自己的提示词（phrase users），说明它是大家公认好用的料。
// 数据由 data/stream/README.md 里的脚本从原始记录算出，和 prompts.txt.gz 一行对一行。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";

export type WorldPrior = {
  /** 第 i 句提示词的底分（>0），和 corpus.prompts 一行对一行 */
  promptWeight: Float64Array;
  /** 累加，用来按底分抽 */
  cumulative: Float64Array;
  /** 料 → 用过它的不同的人数（只收 2 人以上的） */
  phraseUsers: Map<string, number>;
  maxLogUsers: number;
};

let cached: WorldPrior | null | undefined;

export function loadPrior(promptCount: number): WorldPrior | null {
  if (cached !== undefined) {
    return cached;
  }
  try {
    const dir = join(process.cwd(), "data/stream");
    const weights = gunzipSync(readFileSync(join(dir, "prompt-prior.txt.gz")))
      .toString("utf8")
      .split("\n")
      .filter(Boolean)
      .map(Number);
    if (weights.length !== promptCount) {
      cached = null;
      return cached;
    }
    const promptWeight = Float64Array.from(weights);
    const cumulative = new Float64Array(promptWeight.length);
    let run = 0;
    promptWeight.forEach((w, i) => {
      run += Math.max(0, w);
      cumulative[i] = run;
    });
    const users = JSON.parse(
      gunzipSync(readFileSync(join(dir, "phrase-users.json.gz"))).toString(
        "utf8"
      )
    ) as Record<string, number>;
    const phraseUsers = new Map(Object.entries(users));
    let max = 1;
    for (const u of phraseUsers.values()) {
      max = Math.max(max, u);
    }
    cached = {
      promptWeight,
      cumulative,
      phraseUsers,
      maxLogUsers: Math.log1p(max),
    };
  } catch {
    cached = null;
  }
  return cached;
}

/** 按底分抽一句提示词的编号。 */
export function drawPrompt(prior: WorldPrior, rng: Rng): number {
  const c = prior.cumulative;
  const r = rng() * (c.at(-1) ?? 0);
  let lo = 0;
  let hi = c.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (c[mid] < r) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/** 一样料在全世界的底分：0..1，用的人越多越高。 */
export function worldValue(prior: WorldPrior, phrase: string): number {
  const u = prior.phraseUsers.get(phrase) ?? 1;
  return Math.log1p(u) / prior.maxLogUsers;
}
