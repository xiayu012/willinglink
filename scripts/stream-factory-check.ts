// 加一个新工厂是不是真的只要登记：在内存里登记两个假工厂，不花钱，走一遍真的队列。
//   一个当场做好，一个交出去等回调。做出来的只是几行字，不是图，也不连任何收费服务。
// 用生产库，但只写 claude- 测试身份的行，跑完全部删掉。线上没有登记这两个工厂，不会去碰它们。
//   npx tsx --conditions=react-server scripts/stream-factory-check.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import {
  completeJobs,
  dispatch,
  enqueueBatch,
  roomFor,
} from "../lib/stream/queue";
import { unhost } from "../lib/stream/recipe/image-host";
import { loadImage } from "../lib/stream/recipe/store";
import {
  describeWork,
  genomeFrom,
  tweakWork,
  wordsOfWork,
} from "../lib/stream/record";
import type { Made, Stage } from "../lib/stream/record/format";
import { WORKFLOWS, type Workflow } from "../lib/stream/record/workflows";

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const [, key, value] =
    /^(POSTGRES_URL|BLOB_READ_WRITE_TOKEN)="?([^"]+)"?$/.exec(line) ?? [];
  if (key && value) {
    process.env[key] = value;
  }
}
// 真的出图服务在这里一律当没配好：这个检查不许花钱。
process.env.RUNPOD_API_KEY = "";

const VISITOR = "claude-factory-check";
type Note = { text: string; beat: number };
const isNote = (g: unknown): g is Note =>
  typeof (g as Note | null)?.text === "string" &&
  typeof (g as Note).beat === "number";
const write = (g: unknown): Made => ({
  bytes: Buffer.from(JSON.stringify(g)),
  mime: "text/plain",
});

/** 假工厂的整份登记。真工厂要写的也就是这几样。 */
function placeholder(name: string, make: Workflow["make"]): Workflow {
  const describe = (g: unknown): Stage[] | null =>
    isNote(g)
      ? [
          {
            name: "write",
            ingredients: [{ kind: "prompt", id: `t:${g.text}`, value: g.text }],
          },
          // 图片工厂没有的种类和第二个阶段：记录的格式不用跟着改。
          {
            name: "play",
            ingredients: [{ kind: "beat", id: `b:${g.beat}`, value: g.beat }],
          },
        ]
      : null;
  const restore = ([a, b]: Stage[]): Note => ({
    text: String(a.ingredients[0].value),
    beat: Number(b.ingredients[0].value),
  });
  return {
    factory: "placeholder",
    workflow: name,
    describe,
    restore,
    tweak: (stages, intent) => {
      const g = restore(stages);
      const next =
        intent.type === "language"
          ? [{ ...g, text: intent.words }]
          : Array.from({ length: intent.count }, (_, i) => ({
              ...g,
              beat: g.beat + i + 1,
            }));
      return next.flatMap((n) => {
        const s = describe(n);
        return s ? [s] : [];
      });
    },
    words: (stages) => restore(stages).text,
    make,
  };
}

const handed: { genomes: unknown[]; webhook: string }[] = [];
const limits = {
  ready: () => true,
  dailyCap: () => 50,
  inflight: () => 10,
  accepts: isNote,
};
WORKFLOWS["placeholder-now"] = placeholder("placeholder-now", {
  lane: "placeholder-now",
  maker: async () => ({ ...limits, make: async (g) => write(g) }),
});
WORKFLOWS["placeholder-later"] = placeholder("placeholder-later", {
  lane: "placeholder-later",
  maker: async () => ({
    ...limits,
    batch: () => 4,
    submit: async (genomes, webhook) => {
      handed.push({ genomes, webhook });
      return "remote-1";
    },
    collect: (output) => (output as unknown[]).map(write),
  }),
});

async function main() {
  const sql = postgres(process.env.POSTGRES_URL ?? "", { max: 1 });
  const ids: string[] = [];
  const jobs = async () =>
    await sql<{ id: string; status: string; artifact_id: string }[]>`
      select id::text, status, artifact_id::text from stream.job
      where artifact_id = any(${ids}::uuid[]) order by id`;
  try {
    for (const factory of ["placeholder-now", "placeholder-later"]) {
      const source = {
        id: randomUUID(),
        factory,
        genome: { text: "hi", beat: 1 },
      };
      const record = describeWork({ ...source, parents: [] });
      assert.ok(record);
      assert.deepEqual(genomeFrom(record), source.genome);
      assert.equal(wordsOfWork(source), "hi");
      assert.ok((await roomFor(factory)) > 0);

      const variants = tweakWork(source, { type: "keep", count: 3 });
      const said = tweakWork(source, {
        type: "language",
        words: "hello",
        picture: "",
      });
      assert.equal(variants.length, 3);
      assert.deepEqual(said[0].genome, { text: "hello", beat: 1 });
      const items = [...variants, ...said].map((next) => ({
        id: randomUUID(),
        ...next,
        arm: "mine" as const,
        maker: VISITOR,
      }));
      assert.ok(items.every((i) => i.parents[0] === source.id));
      ids.push(...items.map((i) => i.id));
      await enqueueBatch(VISITOR, factory, items);
    }
    await dispatch();

    // 交出去等回调的那一半：替它回调一次。
    assert.equal(handed.length, 1);
    const url = new URL(handed[0].webhook);
    const jobIds = (url.searchParams.get("job") ?? "").split(",");
    assert.equal(jobIds.length, 4);
    const waiting = (await jobs()).filter((j) => jobIds.includes(j.id));
    assert.ok(waiting.every((j) => j.status === "running"));
    await completeJobs(jobIds, true, handed[0].genomes);

    const done = await jobs();
    assert.equal(done.length, 8);
    assert.ok(done.every((j) => j.status === "done"));
    for (const id of ids) {
      const made = await loadImage(id);
      const [row] = await sql<
        { genome: unknown; origin: string; workflow: string }[]
      >`select genome, record->>'origin' as origin, record->>'workflow' as workflow
        from stream.artifact where id = ${id}`;
      assert.ok(made);
      // 每一件拿回来的都是它自己的那一份，没有串。
      assert.deepEqual(
        JSON.parse(Buffer.from(made.bytes).toString("utf8")),
        row.genome
      );
      assert.equal(row.origin, "keep-variant");
      assert.ok(row.workflow.startsWith("placeholder-"));
    }
    // 没登记谁来做的工厂，排不进队列。
    await assert.rejects(
      enqueueBatch(VISITOR, "nobody-v1", [
        { id: randomUUID(), genome: {}, arm: "mine", maker: null, parents: [] },
      ])
    );
    assert.equal(await roomFor("latent-v1"), 0);
    console.log("ok: 2 placeholder factories, 8 works, registration only");
  } finally {
    await sql`delete from stream.job where artifact_id = any(${ids}::uuid[])`;
    await sql`delete from stream.image where artifact_id = any(${ids}::uuid[])`;
    await sql`delete from stream.artifact where id = any(${ids}::uuid[])`;
    await unhost(ids);
    await sql.end();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
