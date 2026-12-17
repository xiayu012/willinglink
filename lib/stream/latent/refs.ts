// 2026-12-15 到 17 日之间的作品，有一部分是拿一张图当来料、换个地方画出来的，来料图写在它自己的配方里。
// 现在新作品不再拿成品图当来料（老板 2026-12-16 定的生产记录方案），这里只管怎么略微改那些旧作品：
// 来料还是它配方里原来那一张，只把“地方”那句换掉。
//
// 每张新作品只能有一个来源，绝不把两张图合在一起（老板 2026-12-15：“你不要跨图片去结合……
// 我很久以后还要搞版权的事情，你跨了图片，那就混乱的不得了了”）。
// 换的地方来自 data/stream/places.txt.gz，都是没有人的句子，不往里加人。

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";
import type { LatentGenome } from "./genome";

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

/** 把它配方里“地方”那句换成另一个地方，别的原样不动。配方里没有地方可换就返回 null。 */
export function otherPlace(
  source: LatentGenome,
  rng: Rng
): LatentGenome | null {
  const before = source.text[0]?.prompt;
  const place =
    before && source.ask?.includes(before) && usableAsRef(source)
      ? randomPlace(rng)
      : null;
  return place && source.ask
    ? {
        ...source,
        text: [{ prompt: place, w: 1 }],
        ask: source.ask.replace(before, () => place),
      }
    : null;
}
