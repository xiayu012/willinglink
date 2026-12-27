// 我们做过的整套做法（功能），让 AI 用大白话问到（2026-12-27）。按意思在功能里找最对题的一个，不够近就说没有。
// 功能的全文不在这里拼：brain.ts 走 read_feature 那一份，州和身份的限制、条号算读过都一样。
import { CARDS } from "@/lib/fretgone/open/guide-cards";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { embed } from "../shelf";
import { leverVectors, saved, type Vectors } from "./find";

export type Flow = { id: string; text: string };
/** 第一名不到这个就当没有（用真向量考过）。 */
export const FLOOR = 0.65;
const flows = (): Flow[] => ALL_FEATURES.filter((f) => !f.hidden).map((f) => ({ id: f.id, text: [f.title, f.what, f.pickNote, CARDS[f.id]?.use].filter(Boolean).join("\n") }));

type Deps = { flows?: Flow[]; near?: (texts: string[]) => Promise<number[][]>; store?: Vectors };
export type FindFlow = (query: string) => Promise<{ id: string; score: number }[]>;

/** 过线的，近的在前（州、身份不对的由外面跳过）。查不成就抛错。 */
export async function findFlow(query: string, { flows: all = flows(), near = embed, store = saved }: Deps = {}): Promise<{ id: string; score: number }[]> {
  const [{ vectors }, [q]] = await Promise.all([leverVectors(all, { near, store }, (f) => f.text), near([query.slice(0, 1500)])]);
  return all.map((f, i) => ({ id: f.id, score: +vectors[i].reduce((n, x, j) => n + x * q[j], 0).toFixed(3) })).filter((x) => x.score >= FLOOR).sort((a, b) => b.score - a.score);
}

/** read_our_way 交回去的东西：第一个过得了门的功能全文。 */
export async function ourWay(question: string, refused: (id: string) => unknown, read: (id: string) => unknown, find: FindFlow = findFlow): Promise<{ out: unknown; id?: string; score?: number }> {
  try {
    const hit = (question.trim() ? await find(question) : []).find((x) => !refused(x.id));
    return hit ? { out: read(hit.id), ...hit } : { out: { note: "nothing close" } };
  } catch (e) {
    console.warn("our way failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return { out: { error: "the look-up failed, call it once more" } };
  }
}
