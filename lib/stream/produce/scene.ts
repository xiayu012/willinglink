import "server-only";

// 场记板：他对着眼前这张说一句话，就照这句话画一张（老板 2026-12-15）。
// 说的是眼前这张，就拿这一张当来料改；说的是脑子里另一张，就从零画。哪一种由模型判断（direct.ts）。
// 画好的是他自己的东西：一直摆在他右上角，只有他看得到，不进公共池、不进信息流，也不拿来繁殖（老板 2026-12-15）。
// 他的原话只记在 stream.scene，不放进作品描述：描述会跟着图发给所有人的浏览器。
import {
  freshSeed,
  isLatentGenome,
  LATENT_FACTORY,
  mainPrompt,
} from "../latent/genome";
import { latentConfigured, latentDailyCap } from "../latent/render";
import { enqueueBatch } from "../queue";
import {
  imagesToday,
  loadArtifact,
  recordScene,
  sceneStates,
  scenesToday,
} from "../recipe/store";
import { direct } from "./direct";

/** 一个人一天最多说多少次（算在每天总张数里面）。 */
const PER_VISITOR = 100;

export type SceneReply =
  | { state: "drawing" }
  | { state: "declined"; say: string }
  | { state: "full" };

export async function makeScene(ask: {
  id: string;
  visitor: string;
  source: string | null;
  words: string;
}): Promise<SceneReply> {
  const { id, visitor, words } = ask;
  const [mine, today] = await Promise.all([
    scenesToday(visitor),
    imagesToday(LATENT_FACTORY),
  ]);
  if (
    !latentConfigured() ||
    mine >= PER_VISITOR ||
    today.planned >= latentDailyCap()
  ) {
    return { state: "full" };
  }
  const found = ask.source ? await loadArtifact(ask.source) : null;
  const front = found && isLatentGenome(found.genome) ? found.genome : null;
  const told = await direct(words, front ? mainPrompt(front) : "");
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
  const from = told.kind === "this" && front ? ask.source : null;
  // 先记成他自己的，再去画：中间出错也不会漏进信息流。
  await recordScene({
    id,
    visitor,
    source: ask.source,
    words,
    about: from ? "this" : "new",
  });
  await enqueueBatch(visitor, LATENT_FACTORY, [
    {
      id,
      genome: {
        noise: [{ seed: freshSeed(Math.random), w: 1 }],
        text: [
          { prompt: from ? told.picture : told.prompt.slice(0, 590), w: 1 },
        ],
        ...(from ? { refs: [from], ask: told.prompt } : {}),
      },
      arm: "mine",
      maker: visitor,
      parents: from ? [from] : [],
      asked: true,
    },
  ]);
  return { state: "drawing" };
}

export { sceneStates };
