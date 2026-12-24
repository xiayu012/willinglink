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
  grow,
  roomy,
  strong,
} from "../lib/stream/comfy/fill";
import { settle } from "../lib/stream/record/spots";
import {
  COMFY_FACTORY,
  COMFY_FLOWS,
  freshComfy,
  isComfyGenome,
} from "../lib/stream/comfy/genome";
import {
  allWordsOfWork,
  describeWork,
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
// 没说画法：新画的走写实，改一张就沿用这张自己的那份；明说了才换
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
    prompt: `(${area.find}:1.4), (${area.draw}:1.3)`,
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
  // 线上真出过的一串：人悬着、加猫、换红大衣、猫跳起来。旧猫不再画，人和大衣都在，新框让开人
  const floater = {
    ...man,
    box: [0.4, 0.51, 0.6, 0.75] as Spot["box"],
    draw: "1person, solo, floating, forest path, autumn forest",
  };
  const sat = { ...cat, box: [0.43, 0.77, 0.58, 0.89] as Spot["box"] };
  const coat: Spot = {
    find: "dress",
    how: "replace",
    box: [0.46, 0.61, 0.54, 0.71],
    draw: "long red coat",
  };
  const leap = { ...jump, box: [0.47, 0.7, 0.6, 0.85] as Spot["box"] };
  assert.deepEqual(settle([floater, sat, coat, leap]), [floater, coat, leap]);
  assert.deepEqual(aside(leap.box, [floater.box]), [0.47, 0.75, 0.6, 0.85]);
  // 挪动穿了大衣的人，大衣跟着走
  const sit = {
    ...floater,
    find: "person",
    draw: "1girl, solo, sitting, a, b",
  };
  assert.deepEqual(settle([floater, sat, coat, sit]), [
    sat,
    { ...sit, draw: "1girl, long red coat, solo, sitting, a, b" },
  ]);
  // 在别处再加一只猫：两只都画
  const second = { ...cat, box: [0.1, 0.77, 0.25, 0.89] as Spot["box"] };
  assert.equal(settle([sat, second]).length, 2);
  // 同一样东西换了状态是分支，不是累加：着火再压扁，着火那句不留；蓝屋顶不冲突，留着；救火时修过的跟着走
  const roof: Spot = {
    find: "roof",
    how: "change",
    box: [0.47, 0.7, 0.64, 0.78],
    draw: "blue roof",
  };
  const mend: Spot = { ...roof, find: "window", how: "fix", draw: "window" };
  const crushed: Spot = {
    ...fire,
    find: "house",
    draw: "crushed house, giant boulder, flattened, rubble, snow, trees",
  };
  assert.deepEqual(settle([roof, fire, mend, crushed]), [roof, crushed]);
  // 另一栋房子着火，不相干
  const far = { ...crushed, box: [0.05, 0.4, 0.3, 0.8] as Spot["box"] };
  assert.equal(settle([fire, far]).length, 2);
  // 裙子换红大衣，大衣再换蓝的：只留蓝大衣，找的还是原图里的裙子
  const blue: Spot = {
    ...coat,
    find: "coat",
    how: "change",
    draw: "blue coat",
  };
  assert.deepEqual(settle([floater, coat, blue]), [
    floater,
    { ...blue, find: "dress", how: "replace" },
  ]);
  // 换大衣不会被当成换人
  const robot: Spot = {
    ...floater,
    find: "person",
    how: "replace",
    draw: "robot",
  };
  assert.deepEqual(settle([floater, robot]), [{ ...robot, how: "add" }]);
  // 存进制作方法时就删掉了，不是画的时候才跳过
  assert.deepEqual(settle(settle([roof, fire, crushed])), [roof, crushed]);
  // 线上真出过的：加的时候写 1cat，跳的时候写 black cat，框只压着一角，也是同一只
  const one: Spot = {
    ...cat,
    draw: "1cat, solo, black fur, sitting, path, leaves",
    box: [0.42, 0.72, 0.58, 0.84],
  };
  const up: Spot = { ...jump, box: [0.53, 0.69, 0.65, 0.81] };
  assert.deepEqual(settle([one, up]), [up]);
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
  const again = say(now, { spot: { ...spot, find: "thing9", draw: "last" } });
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
console.log("ok: comfy factory record, edit and fill");
