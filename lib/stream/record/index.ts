// 通用生产记录的入口：新作品写一份，旧作品照原来的字段读成同一种样子。见 README.md。
import type { Rng } from "../recipe/factory";
import {
  type Intent,
  type Origin,
  type ProductionRecord,
  RECORD_VERSION,
  readRecord,
  workRef,
  type Spot,
} from "./format";
import { steps } from "./spots";
import { WORKFLOWS } from "./workflows";

export type { Ingredient, ProductionRecord } from "./format";

/** 作品表里的一行（和它在场记板记录里说的是哪一种，没有就是 null）。 */
export type WorkRow = {
  id: string;
  factory: string;
  genome: unknown;
  parents: string[];
  about?: string | null;
  record?: unknown;
};

const CAUSE: Record<Origin, string> = {
  fresh: "stock",
  "keep-variant": "keep",
  "language-edit": "language",
  "language-new": "language",
};

function originOf(row: WorkRow): Origin {
  if (row.about) {
    return row.about === "this" ? "language-edit" : "language-new";
  }
  return row.parents.length > 0 ? "keep-variant" : "fresh";
}

/** 照作品本身的字段写出记录。认不出的工厂或坏掉的配方返回 null。 */
export function describeWork(row: WorkRow): ProductionRecord | null {
  const flow = WORKFLOWS[row.factory];
  const stages = flow?.describe(row.genome);
  if (!stages) {
    return null;
  }
  const origin = originOf(row);
  const [parent, ...others] = row.parents;
  return {
    v: RECORD_VERSION,
    factory: flow.factory,
    workflow: flow.workflow,
    stages,
    origin,
    parent: parent ? workRef(parent) : null,
    cause: {
      type: CAUSE[origin],
      // 用户的原话留在场记板自己的记录里，这里只写去哪里找。
      ...(row.about ? { ref: `scene:${row.id}` } : {}),
    },
    ...(others.length > 0 ? { alsoFrom: others.map(workRef) } : {}),
  };
}

/** 一件作品的记录：存了就用存的，没存的（旧作品）照原来的字段读出来。 */
export const recordOf = (row: WorkRow): ProductionRecord | null =>
  readRecord(row.record) ?? describeWork(row);

/**
 * 略微改一件作品，得到几份新配方。所有“从这一张往下造”都走这里：留下后的变体、对着它说话改。
 * 只有一个父作品，就是它自己。认不出的、或这条工作流没登记怎么改的，返回空。
 */
export function tweakWork(
  source: Pick<WorkRow, "id" | "factory" | "genome">,
  intent: Intent,
  rng: Rng = Math.random
): { genome: unknown; parents: [string] }[] {
  const flow = WORKFLOWS[source.factory];
  const stages = flow?.describe(source.genome);
  return (
    (stages && flow.tweak?.(stages, intent, rng, source.id))?.map((next) => ({
      genome: flow.restore(next),
      parents: [source.id],
    })) ?? []
  );
}

/** 对着这件作品说话时，拿给语言模型改的那句话。认不出就是空的。 */
export function wordsOfWork(source: Pick<WorkRow, "factory" | "genome">) {
  const flow = WORKFLOWS[source.factory];
  const stages = flow?.describe(source.genome);
  return (stages && flow.words?.(stages)) ?? "";
}

/** 除了改那句话，这件作品还能怎么改（旋钮、局部）。不能就是 null。 */
export function editsOfWork(source: Pick<WorkRow, "factory" | "genome">) {
  const flow = WORKFLOWS[source.factory];
  const stages = flow?.describe(source.genome);
  return (stages && flow.edits?.(stages)) ?? null;
}

/** 这件作品里用户能影响的每一句话：那句描述，加上局部重画写的。发布前复查用这个。 */
export function allWordsOfWork(source: Pick<WorkRow, "factory" | "genome">) {
  const spots =
    (source.genome as { spots?: Spot[] } | null)?.spots?.filter(
      (s) => !s.light || s.ask
    ) ?? [];
  return [
    wordsOfWork(source),
    ...steps(spots).map((s) => `${s.find}: ${s.draw}${s.ask ? `. ${s.ask}` : ""}`),
  ]
    .filter(Boolean)
    .join("\n");
}

/** 从记录还原成能直接生产的配方。 */
export function genomeFrom(record: ProductionRecord): unknown {
  return Object.values(WORKFLOWS)
    .find((w) => w.workflow === record.workflow)
    ?.restore(record.stages);
}
