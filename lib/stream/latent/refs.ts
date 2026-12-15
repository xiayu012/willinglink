// 拿赞过的图本身当来料（老板 2026-12-15 同意的第二阶段；小样里他选了“参考一张”和“参考两张”）。
//
// 一句话说不全他喜欢的是什么（脸、光线、配色、整体味道），所以把图原样交给出图机器重新画：
//   - 参考一张：留住主体和味道，换一个地方、换姿势和角度。
//   - 参考两张：把这张的主体，放进他赞过的另一张（只有地方的）里。
// 图只当来料喂进去，不分析、不打标签；用了哪几张、说了什么话都记在作品里，随时能一模一样地重画。
// 换的只有地方（data/stream/places.txt.gz，都是没有人的句子），不往里加人。

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";
import { type Judged, scoreJudgments } from "../recipe/value";
import { freshSeed, type LatentGenome } from "./genome";
import type { Line } from "./line";

// 描述里提到未成年人（或看不出是不是成年）的图，一律不拿来当来料，只走换词。宁可多挡。
// “young”只有明说是成年人的（young woman / man / adult…）才放行：“a young chef”画出来可能就是个孩子。
const MINOR =
  /\b(\w*girl\w*|\w*boys?|boyish|child\w*|kid(s|do|die|dies|core)?|teen\w*|bab(y|ies)|toddlers?|infants?|newborns?|daughters?|sons?|grandsons?|granddaughters?|famil(y|ies)|sisters?|brothers?|siblings?|school\w*|students?|pupils?|loli\w*|chibi|petite|youth\w*|younger|youngster\w*|young(?! (wom[ae]n|m[ae]n|adults?|lad(y|ies)|couples?)\b)|princess(es)?|princes?|juniors?|minors?|adolescen\w*|(\d|1[0-7]) ?-?(year|yr|yo)\w*)\b/i;
const LIVING =
  /\b((wo)?m[ae]n|persons?|people|humans?|lad(y|ies)|guys?|couples?|twins?|famil(y|ies)|portraits?|faces?|hair|wearing|dressed|he|she|his|hers?|him|they|warriors?|kings?|queens?|princ\w*|knights?|soldiers?|characters?|models?|doctors?|wizards?|witch(es)?|god(s|dess\w*)?|angels?|robots?|creatures?|monsters?|cats?|dogs?|birds?|dragons?|horses?|animals?|fair(y|ies)|aliens?|astronauts?|vendors?|cars?|trucks?|motorcycles?|bikes?)\b/i;
const PLACE =
  /\b(streets?|cit(y|ies)|forests?|beach(es)?|mountains?|deserts?|villages?|markets?|temples?|caves?|gardens?|castles?|stations?|lakes?|rivers?|islands?|ruins?|canyons?|alley\w*|bridges?|waterfalls?|jungles?|valleys?|fields?|rooms?|landscapes?|meadows?|ocean|sea|coast)\b/i;

const mainPrompt = (g: LatentGenome) =>
  [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";

/** 能不能拿这张图当来料。 */
export const usableAsRef = (g: LatentGenome) =>
  !g.text.some((t) => MINOR.test(t.prompt));

const isPlaceOnly = (g: LatentGenome) =>
  !g.refs && PLACE.test(mainPrompt(g)) && !LIVING.test(mainPrompt(g));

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

/** 参考一张：同一个主体和味道，换个地方重画。 */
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

/** 参考两张：一张出主体，另一张（只有地方的）出世界。凑不出这样一对就返回 null。 */
export function twoRefs(
  line: Line,
  judged: Judged<LatentGenome>[],
  rng: Rng
): LatentGenome | null {
  if (!usableAsRef(line.head)) {
    return null;
  }
  const scores = scoreJudgments(judged);
  const kept = judged.filter(
    (j) =>
      j.artifactId !== line.headId &&
      (scores.get(j.artifactId) ?? 0) > 0 &&
      (j.liked || j.saved || j.captured || j.shared) &&
      usableAsRef(j.genome)
  );
  const headIsPlace = isPlaceOnly(line.head);
  const others = kept.filter((j) => isPlaceOnly(j.genome) !== headIsPlace);
  const other = others[Math.floor(rng() * others.length)];
  if (!other) {
    return null;
  }
  const subject = headIsPlace
    ? { id: other.artifactId, g: other.genome }
    : { id: line.headId, g: line.head };
  const world = headIsPlace ? line.headId : other.artifactId;
  return {
    noise: [{ seed: freshSeed(rng), w: 1 }],
    text: [{ prompt: mainPrompt(subject.g), w: 1 }],
    refs: [subject.id, world],
    ask: "One new picture that combines both reference images: the main subject of image 1, placed in the world of image 2, with the art style, colors and light of image 2. New pose, new camera angle. Do not add any person who is not in image 1.",
  };
}
