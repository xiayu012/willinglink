// 拿赞过的图本身当来料（老板 2026-12-15 同意的第二阶段；小样里他选了“参考一张”和“参考两张”）。
//
// 一句话说不全他喜欢的是什么（脸、光线、配色、整体味道），所以把图原样交给出图机器重新画：
// 留住主体和味道，换一个地方、换姿势和角度。
//
// 每张新作品只能有一个来源，绝不把两张图合在一起（老板 2026-12-15：“你不要跨图片去结合……
// 我很久以后还要搞版权的事情，你跨了图片，那就混乱的不得了了”）。来源记在 refs 和 parents 里，一条线往上查得清。
//
// 图只当来料喂进去，不分析、不打标签；用了哪一张、说了什么话都记在作品里，随时能一模一样地重画。
// 换的只有地方（data/stream/places.txt.gz，都是没有人的句子），不往里加人。

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";
import { freshSeed, type LatentGenome } from "./genome";
import type { Line } from "./line";

// 描述里提到未成年人（或看不出是不是成年）的图，一律不拿来当来料，只走换词。宁可多挡。
// “young”只有明说是成年人的（young woman / man / adult…）才放行：“a young chef”画出来可能就是个孩子。
const MINOR =
  /\b(\w*girl\w*|\w*boys?|boyish|child\w*|kid(s|do|die|dies|core)?|teen\w*|bab(y|ies)|toddlers?|infants?|newborns?|daughters?|sons?|grandsons?|granddaughters?|famil(y|ies)|sisters?|brothers?|siblings?|school\w*|students?|pupils?|loli\w*|chibi|petite|youth\w*|younger|youngster\w*|young(?! (wom[ae]n|m[ae]n|adults?|lad(y|ies)|couples?)\b)|princess(es)?|princes?|juniors?|minors?|adolescen\w*|(\d|1[0-7]) ?-?(year|yr|yo)\w*)\b/i;
/** 能不能拿这张图当来料。 */
export const usableAsRef = (g: LatentGenome) =>
  !g.text.some((t) => MINOR.test(t.prompt));

let places: string[] | undefined;
function randomPlace(rng: Rng): string | null {
  if (!places) {
    try {
      places = gunzipSync(
        readFileSync(join(process.cwd(), "data/stream/places.txt.gz"))
      )
        .toString("utf8")
        .split("\n")
        .filter(Boolean);
    } catch {
      places = [];
    }
  }
  return places[Math.floor(rng() * places.length)] ?? null;
}

/** 同一个主体和味道，换个地方重画。 */
export function oneRef(line: Line, rng: Rng): LatentGenome | null {
  const place = usableAsRef(line.head) ? randomPlace(rng) : null;
  if (!place) {
    return null;
  }
  return {
    noise: [{ seed: freshSeed(rng), w: 1 }],
    text: [{ prompt: place, w: 1 }],
    refs: [line.headId],
    ask: `Keep the main subject of the reference image recognizable, and keep its art style, colors and light. Make a completely new picture with a new pose, a new camera angle and a new place. Do not add any person who is not in the reference image. The new place: ${place}.`,
  };
}
