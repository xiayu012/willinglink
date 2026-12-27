// 信写完以后递的是一整个功能的做法，不是几条短招（2026-12-27）。按意思在功能里找最对题的一个，不够近就不递。
// 功能的全文不在这里拼：case-file.ts 走 read_feature 那条路拿，州的限制、条号算读过都跟原来一样。
import { CARDS } from "@/lib/fretgone/open/guide-cards";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { embed } from "../shelf";
import { leverVectors, saved, type Vectors } from "./find";

export type Flow = { id: string; text: string };
/** 第一名不到这个就不递。借用短招那边的“没把握”线（find.ts SURE）；还没用真向量拿功能考过。 */
export const FLOOR = 0.65;
const flows = (): Flow[] => ALL_FEATURES.filter((f) => !f.hidden).map((f) => ({ id: f.id, text: [f.title, f.what, f.pickNote, CARDS[f.id]?.use].filter(Boolean).join("\n") }));

type Deps = { flows?: Flow[]; near?: (texts: string[]) => Promise<number[][]>; store?: Vectors };
export type FindFlow = (query: string) => Promise<{ id: string; score: number }[]>;

/** 过线的前几名（州不对的由外面跳过）。查不成就是空的。 */
export async function findFlow(query: string, { flows: all = flows(), near = embed, store = saved }: Deps = {}): Promise<{ id: string; score: number }[]> {
  try {
    const [{ vectors }, [q]] = await Promise.all([leverVectors(all, { near, store }, (f) => f.text), near([query.slice(0, 1500)])]);
    return all.map((f, i) => ({ id: f.id, score: +vectors[i].reduce((n, x, j) => n + x * q[j], 0).toFixed(3) })).filter((x) => x.score >= FLOOR).sort((a, b) => b.score - a.score).slice(0, 3);
  } catch (e) {
    console.warn("find flow failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return [];
  }
}
