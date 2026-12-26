// 老板的 ComfyUI 工作流工厂：不开机、不连库的检查。用一份假的小工作流（不是老板的）看：
// 制作方法能不能原样记下、还原，说话改图是不是只改提示词，填工作流时提示词、种子、尺寸图放对了地方，
// 关掉的节点连带去掉，Windows 路径换成斜杠。
//   npx tsx scripts/stream-comfy-check.ts
import type { Spot, Style } from "../lib/stream/record/format";
import assert from "node:assert/strict";
import {
  type ApiWorkflow,
  fillWorkflow,
  type Recipe,
  already,
  aside,
  DRAFT_FILE,
  grow,
  roomy,
  strong,
} from "../lib/stream/comfy/fill";
import { listed, present, relit, steps } from "../lib/stream/record/spots";
import {
  COMFY_FACTORY,
  COMFY_FLOWS,
  freshComfy,
  isComfyGenome,
} from "../lib/stream/comfy/genome";
import {
  allWordsOfWork,
  describeWork,
  editsOfWork,
  genomeFrom,
  tweakWork,
  wordsOfWork,
} from "../lib/stream/record";
import { stress } from "../lib/stream/record/workflows";

const work = {
  id: "00000000-0000-4000-8000-000000000001",
  factory: COMFY_FACTORY,
  genome: freshComfy("a lighthouse in thick fog", () => 0.25),
};
assert.ok(isComfyGenome(work.genome));
const record = describeWork({ ...work, parents: [] });
assert.ok(record);
assert.equal(record.workflow, "comfy-lonecat-v26");
assert.deepEqual(genomeFrom(record), work.genome);
assert.equal(wordsOfWork(work), "a lighthouse in thick fog");

const [edited] = tweakWork(work, {
  type: "language",
  words: "a lighthouse in thick fog at night",
  picture: "",
});
assert.deepEqual(edited.parents, [work.id]);
assert.deepEqual(edited.genome, {
  ...work.genome,
  prompt: "a lighthouse in thick fog at night",
});
// 没给画法的走写实；改一张就沿用这张自己的那份（章），明说了才换
assert.equal(work.genome.flow, COMFY_FLOWS.photo);
const drawn = { ...work, genome: freshComfy("a fox", () => 0.5, "anime") };
assert.equal(drawn.genome.flow, COMFY_FLOWS.anime);
const flowAfter = (style: Style | null) =>
  (
    tweakWork(drawn, {
      type: "language",
      words: "a fox at night",
      picture: "",
      style,
    })[0].genome as typeof drawn.genome
  ).flow;
assert.equal(flowAfter(null), COMFY_FLOWS.anime);
assert.equal(flowAfter("photo"), COMFY_FLOWS.photo);
// 说“换一张”：话不动，只换种子
const [other] = tweakWork(
  work,
  { type: "language", words: work.genome.prompt, picture: "", again: true },
  () => 0.75
);
assert.deepEqual(other.genome, { ...work.genome, seed: 0.75 * 2 ** 31 });
// 没人点名就不自己往下造
assert.deepEqual(tweakWork(work, { type: "keep", count: 4 }), []);

const template: ApiWorkflow = {
  "1": {
    class_type: "CheckpointLoader",
    inputs: { ckpt_name: "Illustrious\\model.safetensors" },
  },
  "2": { class_type: "LoadImage", inputs: { image: "old.png" } },
  "3": { class_type: "Caption", inputs: { image: ["2", 0] } },
  "4": { class_type: "ShowText", inputs: { text: ["3", 0] } },
  "5": {
    class_type: "Join",
    inputs: { string_1: ["4", 0], string_2: ["6", 0] },
  },
  "6": { class_type: "Positive", inputs: { text: "old words" } },
  "7": {
    class_type: "Sampler",
    inputs: { seed: 1, model: ["1", 0], text: ["5", 0] },
  },
  "8": { class_type: "Stop", inputs: { enable: true, any: ["7", 0] } },
  "9": {
    class_type: "Lora",
    inputs: {
      lora_rows: JSON.stringify([{ name: "SDXL\\detail.safetensors" }]),
    },
  },
};
const recipe: Recipe = {
  prompt: ["6", "text"],
  seeds: [["7", "seed"]],
  image: ["2", "image"],
  set: [
    ["5", "string_1"],
    ["8", "enable", false],
  ].map((s) => (s.length === 2 ? [s[0], s[1], ""] : s)) as Recipe["set"],
  drop: ["3"],
};
const filled = fillWorkflow(template, recipe, work.genome, "size.png");
assert.equal(filled["6"].inputs.text, "a lighthouse in thick fog");
assert.equal(filled["7"].inputs.seed, work.genome.seed);
assert.equal(filled["2"].inputs.image, "size.png");
assert.equal(filled["8"].inputs.enable, false);
assert.equal(filled["5"].inputs.string_1, "");
assert.ok(!filled["3"] && !filled["4"], "看图写字那一段连带去掉");
assert.equal(filled["1"].inputs.ckpt_name, "Illustrious/model.safetensors");
assert.ok(
  String(filled["9"].inputs.lora_rows).includes("SDXL/detail.safetensors")
);
assert.equal(template["6"].inputs.text, "old words", "存着的工作流不被改动");
assert.throws(() =>
  fillWorkflow(template, { ...recipe, drop: ["6"] }, work.genome, "x.png")
);
assert.equal(
  fillWorkflow(template, { ...recipe, lead: "best, " }, work.genome, "x.png")[
    "6"
  ].inputs.text,
  "best, a lighthouse in thick fog"
);
// 旋钮和局部：记得下、还原得回、接得对；没用到就和原来一模一样
const spot = {
  find: "tree",
  draw: "bare grass",
  box: [0, 0.2, 0.3, 0.8] as [number, number, number, number],
  how: "replace" as const,
};
const say = (from: typeof work, more: object) =>
  tweakWork(
    from,
    { type: "language", words: from.genome.prompt, picture: "", ...more },
    () => 0.75
  )[0].genome as typeof work.genome;
const bright = say(work, { dials: { brightness: 9, nonsense: 1 }, spot });
assert.deepEqual(bright, {
  ...work.genome,
  dials: { brightness: 3 },
  spots: [spot],
  base: { work: work.id, done: 0 },
});
assert.ok(isComfyGenome(bright));
assert.deepEqual(
  genomeFrom(
    describeWork({ ...work, genome: bright, parents: [] }) as NonNullable<
      typeof record
    >
  ),
  bright
);
assert.deepEqual(
  say({ ...work, genome: bright }, { dials: { brightness: 0 }, again: true }),
  {
    ...work.genome,
    seed: 0.75 * 2 ** 31,
  }
);
assert.ok(
  allWordsOfWork({ ...work, genome: bright }).includes("bare grass"),
  "发布前连局部写的话一起复查"
);
const full: ApiWorkflow = {
  ...template,
  "10": {
    class_type: "Detailer",
    inputs: {
      image: ["7", 0],
      prompt: "Face",
      denoise: 0.3,
      inpaint_positive: ["11", 0],
    },
  },
  "11": { class_type: "Text", inputs: { text: "face" } },
  "12": { class_type: "Save", inputs: { images: ["10", 0] } },
};
const able: Recipe = {
  ...recipe,
  dials: { brightness: { "3": [["tone", "gamma", 0.5]] } },
  tail: {
    into: ["12", "images"],
    nodes: [{ id: "tone", class_type: "Tone", inputs: { gamma: 1 } }],
  },
  spot: {
    from: ["10", 0],
    into: ["12", "images"],
    size: [1080, 1344],
    parts: {
      change: {},
      fix: {
        "@out": {
          class_type: "Detailer",
          inputs: { image: "@image", prompt: "@find" },
        },
      },
      replace: {
        "@words": {
          class_type: "Text",
          inputs: { text: "photo of @draw", clip: ["1", 1] },
        },
        "@out": {
          class_type: "Detailer",
          inputs: { image: "@image", prompt: "@find", words: ["@words", 0] },
        },
      },
    },
  },
};
assert.deepEqual(
  fillWorkflow(full, able, work.genome, "x.png"),
  fillWorkflow(full, recipe, work.genome, "x.png")
);
const toned = fillWorkflow(
  full,
  able,
  { ...bright, spots: undefined },
  "x.png"
);
assert.deepEqual(toned.tone.inputs, { gamma: 0.5, image: ["10", 0] });
assert.deepEqual(toned["12"].inputs.images, ["tone", 0]);
const parts = fillWorkflow(
  full,
  able,
  {
    ...bright,
    dials: undefined,
    spots: [spot, { ...spot, how: "fix" as const }],
  },
  "x.png"
);
assert.deepEqual(parts["12"].inputs.images, ["spot1-paste", 0]);
assert.deepEqual(parts["spot1-crop"].inputs.image, ["spot0-paste", 0]);
assert.deepEqual(parts["spot0-out"].inputs, {
  image: ["spot0-crop", 0],
  prompt: "tree",
  words: ["spot0-words", 0],
});
assert.deepEqual(parts["spot0-words"].inputs, {
  text: "photo of bare grass",
  clip: ["1", 1],
});
assert.deepEqual(parts["spot1-out"].inputs, {
  image: ["spot1-crop", 0],
  prompt: "tree",
});
assert.equal(parts["10"].inputs.prompt, "Face", "修脸那一步照旧");
// 整个框重画：不裁，交整张图和框的位置大小；接在前面改过的后面。工作流没登记这种改法就不画
{
  const plan = able.spot as NonNullable<Recipe["spot"]>;
  const area = { ...spot, how: "area" as const };
  const g = { ...bright, dials: undefined, spots: [spot, area] };
  const flow = fillWorkflow(
    full,
    {
      ...able,
      spot: {
        ...plan,
        parts: {
          ...plan.parts,
          area: {
            "@out": {
              class_type: "Paint",
              inputs: {
                negative: "@others text",
                image: "@image",
                x: "@left",
                y: "@top",
                w: "@width",
                h: "@height",
                prompt: "@draw",
              },
            },
          },
        },
      },
    },
    g,
    "x.png"
  );
  const near = (n: number, size: number) => Math.round((n * size) / 8) * 8;
  const [w, h] = plan.size;
  const box = roomy(area.box);
  assert.deepEqual(flow["spot1-out"].inputs, {
    negative: " text",
    image: ["spot0-paste", 0],
    x: near(box[0], w),
    y: near(box[1], h),
    w: Math.max(64, near(box[2], w) - near(box[0], w)),
    h: Math.max(64, near(box[3], h) - near(box[1], h)),
    prompt: `(${area.draw}:1.4), (${area.draw}:1.3)`,
  });
  assert.deepEqual(flow["12"].inputs.images, ["spot1-out", 0]);
  assert.ok(!flow["spot1-crop"] && !flow["spot1-paste"]);
  assert.throws(() => fillWorkflow(full, able, g, "x.png"));
}
// 框放大但不出画面，太小的放到够用；东西本身加重，最后两个背景词不加重
{
  const [l, t, r, b] = roomy([0.9, 0.95, 0.98, 1]);
  assert.ok(l >= 0 && t >= 0 && r <= 1.0001 && b <= 1.0001);
  assert.ok(r - l > 0.239 && b - t > 0.239);
  assert.deepEqual(roomy([0, 0, 1, 1]), [0, 0, 1, 1]);
  const house = roomy([0.4, 0.7, 0.6, 0.8]);
  assert.ok(Math.abs(house[3] - 0.8) < 1e-9 && house[1] < 0.57, "只往上长");
  const person: [number, number, number, number] = [0.42, 0.62, 0.58, 0.84];
  assert.equal(
    roomy([0.43, 0.84, 0.57, 0.94], [person])[1],
    0.84,
    "不盖到上面的人"
  );
  assert.equal(
    roomy([0.68, 0.62, 0.82, 0.83], [[0.47, 0.68, 0.65, 0.82]])[0],
    0.65
  );
  assert.deepEqual(
    roomy([0.45, 0.7, 0.55, 0.8], [person]),
    roomy([0.45, 0.7, 0.55, 0.8])
  );
  // 标签串里新加的说重一点；白话和大改的不动
  const list = Array.from({ length: 20 }, (_, n) => `tag${n}`).join(", ");
  assert.equal(stress(list, `night, ${list}`), `(night:1.25), ${list}`);
  assert.equal(
    stress(`(night:1.25), ${list}`, `(night:1.25), ${list}`),
    `(night:1.25), ${list}`
  );
  assert.equal(stress("a red fox", "a blue fox"), "a blue fox");
  assert.equal(
    strong("cat, sitting, path, leaves"),
    "(cat, sitting:1.3), path, leaves"
  );
  assert.equal(strong("cat"), "(cat:1.3)");
  // 以前改过的东西，加新东西时不再说一遍；自己的名字和背景留着
  const fire = {
    find: "small cabin",
    box: [0.47, 0.73, 0.64, 0.91] as [number, number, number, number],
    how: "area" as const,
    draw: "burning house, huge flames, fire, snowy ground, pine trees",
  };
  const man = {
    ...fire,
    find: "person",
    how: "add" as const,
    draw: "1person, solo, watching fire, snowy riverbank, burning cabin",
  };
  assert.equal(
    strong(man.draw, already(man, [fire])),
    "(1person, solo:1.3), snowy riverbank"
  );
  const cat = {
    ...man,
    find: "cat",
    draw: "black cat, solo, sitting, path, leaves",
  };
  const jump = { ...cat, draw: "black cat, solo, jumping, path, leaves" };
  assert.equal(
    strong(jump.draw, already(jump, [cat])),
    "(black cat, solo, jumping:1.3), path, leaves"
  );
  // 清单：一样东西一条。人悬着、加猫、人换红大衣、猫跳起来，最后只有两条
  const floater: Spot = {
    ...man,
    box: [0.4, 0.51, 0.6, 0.75],
    draw: "1person, solo, floating, forest path, autumn forest",
  };
  const sat: Spot = { ...cat, box: [0.43, 0.77, 0.58, 0.89] };
  const coat: Spot = {
    find: "coat",
    how: "change",
    box: [0.46, 0.61, 0.54, 0.71],
    draw: "1person, red coat, solo, floating, path, forest",
  };
  const leap: Spot = { ...jump, box: [0.47, 0.7, 0.6, 0.85] };
  const { find, how, box, draw } = coat;
  const dressed: Spot = {
    ...floater,
    look: { find, how: "change", box, draw },
  };
  assert.equal(how, "change");
  let things = listed([], floater);
  things = listed(things, sat);
  things = listed(things, coat, 1);
  assert.deepEqual(things, [dressed, sat], "换衣服，人还是那个人，还在原位");
  assert.deepEqual(steps(things), [floater, coat, sat], "先加人，再换衣服");
  assert.equal(present(dressed), coat.draw);
  // 裙子换大衣也是只换衣服；坐下来才整个重加，红大衣由新的那条写着；猫换成狗整个换
  const swap: Spot = { ...coat, find: "dress", how: "replace" };
  assert.equal(listed([floater], swap, 1)[0].look?.how, "replace");
  const sits: Spot = { ...floater, draw: "woman, sitting, red coat, a, b" };
  assert.deepEqual(listed([dressed, sat], sits, 1), [sat, sits]);
  const dog: Spot = { ...sat, how: "replace", draw: "brown dog" };
  assert.deepEqual(listed([sat], dog, 1), [{ ...dog, how: "add" }]);
  things = listed(things, leap, 2);
  assert.deepEqual(things, [dressed, leap], "旧猫不留");
  assert.deepEqual(aside(leap.box, [floater.box]), [0.47, 0.75, 0.6, 0.85]);
  // 没指明是哪一样，就是新东西；编号不对也不会丢掉别的
  assert.equal(listed([sat], leap).length, 2);
  assert.equal(listed([sat], leap, 7).length, 2);
  // 着火再压扁是分支：着火那条不留；不相干的屋顶、站在旁边的人留着；修过火的地方跟着走
  const roof: Spot = {
    find: "roof",
    how: "change",
    box: [0.1, 0.4, 0.3, 0.5],
    draw: "blue roof",
  };
  const mend: Spot = {
    find: "window",
    how: "fix",
    box: [0.5, 0.78, 0.56, 0.84],
    draw: "window",
  };
  const near: Spot = { ...man, box: [0.55, 0.75, 0.62, 0.9] };
  const crushed: Spot = {
    ...fire,
    find: "house",
    draw: "giant boulder, broken planks, rubble, snow, trees",
  };
  assert.deepEqual(listed([roof, fire, mend, near], crushed, 2), [
    roof,
    near,
    { ...crushed, find: "small cabin" },
  ]);
  // 原图里的东西换形状：框不能比它原来的小
  const wide: Spot = { ...fire, box: [0.4, 0.3, 0.8, 0.7] };
  const sunk: Spot = { ...fire, how: "add", box: [0.55, 0.5, 0.75, 0.7] };
  assert.deepEqual(listed([wide], sunk, 1)[0].box, [0.4, 0.3, 0.8, 0.7]);
  // 躺在路上的人不为了让猫就抬到半空
  assert.deepEqual(
    aside([0.39, 0.49, 0.63, 0.87], [[0.43, 0.78, 0.59, 0.89]]),
    [0.39, 0.49, 0.63, 0.87]
  );
  // 修一修不算换样子，旧的那条还在
  assert.deepEqual(listed([fire], mend, 1), [fire, mend]);
  // 原图里的裙子换大衣，大衣再换蓝的：只留蓝大衣，找的还是裙子
  const gown: Spot = {
    find: "dress",
    how: "replace",
    box: coat.box,
    draw: "red coat",
  };
  assert.deepEqual(listed([gown], { ...coat, draw: "blue coat" }, 1), [
    { ...gown, draw: "blue coat" },
  ]);
  // 给人戴帽子：框就在人身上，不让开
  assert.deepEqual(
    aside([0.45, 0.51, 0.55, 0.58], [floater.box]),
    [0.45, 0.51, 0.55, 0.58]
  );
  // 小东西往外少放，大东西照旧
  assert.equal(grow(86, 134), 10);
  assert.equal(grow(600, 600), 36);
}
// 接着改很多次：前面改过的一块都不丢
{
  let now: typeof work = work;
  for (let n = 0; n < 10; n += 1) {
    const genome = say(now, {
      spot: { ...spot, find: `thing${n}`, draw: `change ${n}` },
    });
    assert.ok(isComfyGenome(genome));
    now = { ...work, genome };
  }
  // 同一样东西再改一次，换掉它自己那一下，不往上加
  const again = say(now, { spot: { ...spot, draw: "last" }, of: 10 });
  assert.ok(isComfyGenome(again));
  assert.equal(again.spots?.length, 10);
  assert.equal(again.spots?.at(-1)?.draw, "last");
  assert.deepEqual(
    (now.genome as { spots?: { draw: string }[] }).spots?.map((s) => s.draw),
    Array.from({ length: 10 }, (_, n) => `change ${n}`)
  );
}
// 反向词：接在工作流原来的反向词后面；作品没带反向词就不动；没登记反向位置也不动
{
  const withNeg = {
    ...template,
    "99": { class_type: "Negative", inputs: { negative: "blurry" } },
  };
  const neg = { ...work.genome, negative: "text, watermark" };
  assert.equal(
    fillWorkflow(
      withNeg,
      { ...recipe, negative: ["99", "negative"] },
      neg,
      "x.png"
    )["99"].inputs.negative,
    "blurry, text, watermark"
  );
  assert.equal(
    fillWorkflow(
      withNeg,
      { ...recipe, negative: ["99", "negative"] },
      { ...neg, replaceNegative: true },
      "x.png"
    )["99"].inputs.negative,
    "text, watermark"
  );
  assert.equal(
    fillWorkflow(
      withNeg,
      { ...recipe, negative: ["99", "negative"] },
      work.genome,
      "x.png"
    )["99"].inputs.negative,
    "blurry"
  );
  assert.equal(
    fillWorkflow(withNeg, recipe, neg, "x.png")["99"].inputs.negative,
    "blurry"
  );
}

{
  const night = relit({ words: "night, moonlight", parts: ["sky", "road"] });
  assert.equal(night.length, 2);
  assert.ok(night.every((s) => s.light && s.how === "change"));
  assert.deepEqual(night[0].box, [0, 0, 1, 1]);
}

// 改图模型：说一整句话改眼前这张。每一步按先后重放，换了样子的旧步骤照放但不再给 Luna 看，模型只装一次
{
  const asks = (n: number, more: object = {}) => ({
    spot: { ...spot, find: `thing${n}`, ask: `Change thing ${n}.`, ...more },
  });
  let now = { ...work, genome: say(work, asks(1)) };
  now = { ...work, genome: say(now, asks(2)) };
  now = { ...work, genome: say(now, { ...asks(3), of: 1 }) };
  const light = { words: "night", parts: ["sky"], ask: "Make it night." };
  now = { ...work, genome: say(now, { light }) };
  const spots = now.genome.spots as Spot[];
  assert.ok(isComfyGenome(now.genome));
  assert.deepEqual(
    spots.map((s) => s.ask),
    ["Change thing 1.", "Change thing 2.", "Change thing 3.", "Make it night."]
  );
  assert.deepEqual(
    editsOfWork(now)?.spots.map((s) => s.find),
    ["thing2", "thing3"]
  );
  assert.ok(allWordsOfWork(now).includes("Change thing 1."), "过去的话也复查");
  assert.ok(allWordsOfWork(now).includes("Make it night."));
  const plan = able.spot as NonNullable<Recipe["spot"]>;
  const out = (inputs: Record<string, unknown>) => ({
    "@out": { class_type: "Edit", inputs: { model: ["edit-model", 0], ...inputs } },
  });
  const flow = fillWorkflow(
    full,
    {
      ...able,
      spot: {
        ...plan,
        edit: {
          nodes: { "edit-model": { class_type: "Load", inputs: {} } },
          part: out({ image: "@image", say: "@ask Keep." }),
          all: out({ image: "@image", say: "@ask" }),
        },
      },
    },
    now.genome,
    "x.png"
  );
  assert.equal(flow["edit-model"].class_type, "Load");
  assert.equal(flow["spot0-out"].inputs.say, "Change thing 1. Keep.");
  assert.deepEqual(flow["spot3-out"].inputs.image, ["spot2-out", 0]);
  assert.deepEqual(flow["12"].inputs.images, ["spot3-out", 0]);

  // 从上一张的底稿接着画：前三步已经在底稿里，只做第四步；底稿没了照旧从头画
  assert.deepEqual(now.genome.base, { work: work.id, done: 3 });
  const nowRecord = describeWork({ ...now, parents: [work.id] });
  assert.ok(nowRecord);
  assert.deepEqual(genomeFrom(nowRecord), now.genome);
  const drafted: Recipe = {
    ...able,
    draft: {
      save: { class_type: "Save", inputs: { images: "@image", filename: "@file" } },
      load: { class_type: "LoadImage", inputs: { image: "@file" } },
    },
    spot: {
      ...plan,
      edit: {
        nodes: { "edit-model": { class_type: "Load", inputs: {} } },
        part: out({ image: "@image", say: "@ask Keep." }),
        all: out({ image: "@image", say: "@ask" }),
      },
    },
  };
  const quick = fillWorkflow(full, drafted, now.genome, "x.png", "d.webp");
  assert.equal(quick["draft-in"].inputs.image, "d.webp");
  assert.equal(quick["spot2-out"], undefined);
  assert.deepEqual(quick["spot3-out"].inputs.image, ["draft-in", 0]);
  assert.deepEqual(quick["draft-out"].inputs.images, ["spot3-out", 0]);
  assert.equal(quick["draft-out"].inputs.filename, DRAFT_FILE);
  const slow = fillWorkflow(full, drafted, now.genome, "x.png");
  assert.equal(slow["draft-in"], undefined);
  assert.ok(slow["spot0-out"]);
  // 只拧旋钮：底稿原样往下走，不装改图模型
  const turned = { ...now, genome: say(now, { dials: { warmth: 1 } }) };
  assert.equal(turned.genome.base?.done, 4);
  const same = fillWorkflow(full, drafted, turned.genome, "x.png", "d.webp");
  assert.equal(same["edit-model"], undefined);
  assert.deepEqual(same["12"].inputs.images, ["draft-in", 0]);
  // 换一张、换了描述：底子变了，不能接着画
  assert.equal(say(now, { again: true }).base, undefined);
  assert.equal(say(now, { words: "something else" }).base, undefined);
}
console.log("ok: comfy factory record, edit and fill");
