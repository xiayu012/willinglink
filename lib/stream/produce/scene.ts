import "server-only";

import sharp from "sharp";
import { COMFY_FACTORY, freshComfy } from "../comfy/genome";
// 场记板：他对着眼前这张说一句话，就照这句话画一张（老板 2026-12-15）。
// 说的是眼前这张，就改这一张自己的生产记录、从它放大前的底稿接着画（jimmy 2026-12-26；底稿没了才从头画）；
// 说的是脑子里另一张，就从零画。哪一种由模型判断（direct.ts）。
// 画好的先是他自己的：一直摆在他右上角，只有他看得到。他点了“发布”，才进公共池给别人刷、拿去繁殖（老板 2026-12-17）。
// 他的原话只记在 stream.scene，不放进作品描述：描述会跟着图发给所有人的浏览器。
import { chargeScene, type Proof, sceneCost } from "../credit";
import { isHidden, mayPublish } from "../moderate";
import { enqueueBatch, roomFor } from "../queue";
import { fetchHosted } from "../recipe/image-host";
import {
  loadArtifact,
  recordScene,
  sceneStates,
  sceneStory,
  scenesToday,
  sceneThread,
  setPublished,
} from "../recipe/store";
import { allWordsOfWork, editsOfWork, tweakWork, wordsOfWork } from "../record";
import { direct } from "./direct";

// 出图一律走老板的 ComfyUI 工作流（老板 2026-12-22：小模型 FLUX.2 Klein 以后什么都不用它画）。
// 今天的额度用完就不画，告诉他明天再来，不再退回小模型。
const sceneFactory = () => COMFY_FACTORY;

/** 给听话的模型看的图：缩小就够看清了，也便宜。拿不到就算了，还有描述。 */
async function look(id: string): Promise<Uint8Array | null> {
  try {
    const found = await fetchHosted(id);
    return found
      ? await sharp(found.bytes)
          .resize(768, 768, { fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toBuffer()
      : null;
  } catch {
    return null;
  }
}

/** 一个人一天最多说多少次（算在每天总张数里面）。 */
const PER_VISITOR = 100;

export type SceneReply =
  | { state: "drawing" }
  | { state: "declined"; say: string }
  | { state: "full" }
  /** 剩的不够画一张（../credit） */
  | { state: "short" }
  /** 送的不够、钱包里够：要他的设备签个字再来 */
  | { state: "sign" };

export async function makeScene(ask: {
  id: string;
  visitor: string;
  source: string | null;
  words: string;
  /** 这台设备小钥匙的地址，和它签好的付款 */
  pocket?: string | null;
  proof?: Proof | null;
}): Promise<SceneReply> {
  const { id, visitor, words } = ask;
  const [mine, room, cost] = await Promise.all([
    scenesToday(visitor),
    roomFor(COMFY_FACTORY),
    sceneCost(
      visitor,
      ask.proof?.pocket ?? ask.pocket ?? null,
      ask.proof?.signed ?? null
    ),
  ]);
  if (mine >= PER_VISITOR || room <= 0) {
    return { state: "full" };
  }
  if (cost !== "ok") {
    return { state: cost };
  }
  // 被举报撤下来的，不能拿来接着改。
  const found =
    ask.source && !(await isHidden(ask.source))
      ? await loadArtifact(ask.source)
      : null;
  const here = found && ask.source ? { id: ask.source, ...found } : null;
  const [versions, seen] = here
    ? await Promise.all([sceneThread(visitor, here.id), look(here.id)])
    : [[], null];
  const told = await direct(
    words,
    here && {
      description: wordsOfWork(here),
      seen,
      edits: editsOfWork(here),
      versions: versions.map((v) => ({
        said: v.words,
        description: wordsOfWork(v),
        edits: editsOfWork(v),
      })),
    }
  );
  if (told.kind === "declined") {
    await recordScene({
      id,
      visitor,
      source: ask.source,
      words: null,
      about: "declined",
    });
    return { state: "declined", say: told.say };
  }
  // 他可能想回到前面某一版再改；被撤下来的那一版不行。
  const earlier = told.from > 0 ? versions[told.from] : null;
  const front = earlier && !(await isHidden(earlier.id)) ? earlier : here;
  // 怎么改由那件作品自己的工厂决定（record/workflows.ts）。改不了的（很早的旧作品）就照写好的话从零画。
  // 小模型画的旧作品不再往下改（不再用它画）：照写好的话用工作流从零画。
  const [edited] =
    front && told.kind === "this" && front.factory === COMFY_FACTORY
      ? tweakWork(front, {
          type: "language",
          // 只是换一张、只拧旋钮、只改一小块：话一个字都不动
          words: told.again || !told.prompt ? wordsOfWork(front) : told.prompt,
          again: told.again,
          dials: told.dials,
          spot: told.spot,
          light: told.light,
          // 编号说的是眼前这张的清单；回到前面某一版时对不上
          of: front === here ? told.of : null,
          picture: told.picture,
          style: told.style,
        })
      : [];
  const factory = sceneFactory();
  if ((await roomFor(factory)) <= 0) {
    return { state: "full" };
  }
  // 先记成他自己的，再去画：中间出错也不会漏进信息流。
  const charged = await chargeScene(
    {
      id,
      visitor,
      source: edited && front ? front.id : ask.source,
      words,
      about: edited ? "this" : "new",
    },
    ask.proof
  );
  if (!charged) {
    return { state: "short" };
  }
  await enqueueBatch(visitor, factory, [
    {
      id,
      ...(edited ?? {
        genome: freshComfy(told.prompt, Math.random, told.style),
        parents: [],
      }),
      arm: "mine",
      maker: visitor,
      asked: true,
    },
  ]);
  return { state: "drawing" };
}

export type PublishReply =
  | { state: "published" | "private" }
  | { state: "declined"; say: string };

/**
 * 发布到公共池，或收回来。发布前按现在的两条限制把这张图的描述再听一遍：
 * 图可能是限制改回来之前画的，也可能是照着那时的图改的。听不成就抛错，绝不跳过。
 * 不是他的、或还没画好，返回 null。
 */
export async function publishScene(
  visitor: string,
  id: string,
  on: boolean
): Promise<PublishReply | null> {
  if (!on) {
    return (await setPublished(visitor, id, false))
      ? { state: "private" }
      : null;
  }
  const story = await sceneStory(visitor, id);
  if (!story) {
    return null;
  }
  // 被撤下来的，或屡次违规的人，不能发布。
  if ((await isHidden(id)) || !(await mayPublish(visitor))) {
    return { state: "declined", say: "" };
  }
  for (const work of story) {
    // 有一张看不懂或没通过，就不发布。
    const words = allWordsOfWork(work);
    const told = words ? await direct(words, null) : null;
    if (!told || told.kind === "declined") {
      return { state: "declined", say: told?.say ?? "" };
    }
  }
  return (await setPublished(visitor, id, true))
    ? { state: "published" }
    : null;
}

export { sceneStates };
