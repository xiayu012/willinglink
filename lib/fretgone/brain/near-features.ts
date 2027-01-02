// AI 猜的功能名对不上时，把意思最近的几个真名字还给它（2026-12-25）。
// 网页新路不给它全目录，它只能猜：线上二十来次 read_feature，一多半是编的名字（gate-access-outage、records_request、answer lawsuit），
// 得到一句“没有这个功能”就放弃了，所以法院表格、举报递交这些很少递到用户面前。这里只按字面排序，不调模型，返回的都是功能自己现成的字。
import { UNDER } from "./claimed";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";

const COMMON = new Set("the a an and or of to for in on at by with from your you their they it is are be not no who what when how that this its as if into out one any all has have hoa association board owner owners home homes letter request draft write send ask get feature tool".split(" "));
const stem = (w: string) => w.replace(/(?:ies)$/, "y").replace(/(?:ations?|ments?|ings?|ed|es|s)$/, "");
const words = (s: string) => (s.toLowerCase().replace(/[’']/g, "").match(/[a-z]{3,}/g) ?? []).filter((w) => !COMMON.has(w)).map(stem).filter((w) => w.length > 2);

type Listed = { id: string; title: string; what: string; when?: string };
const index = (list: Listed[]) => {
  const rows = list.map((f) => ({ f, name: new Set(words(`${f.id} ${f.title}`)), about: new Set(words(`${f.what} ${f.when ?? ""}`)) }));
  const seen = new Map<string, number>();
  for (const r of rows) for (const w of new Set([...r.name, ...r.about])) seen.set(w, (seen.get(w) ?? 0) + 1);
  return { rows, weight: (w: string) => Math.log(1 + rows.length / (seen.get(w) ?? rows.length)) };
};
let built: ReturnType<typeof index> | undefined;

/** 它说“放进购物车了”的那一句指的是哪个功能。先看这一轮它真读过的（只读过一个就是它），再按字面找；
 *  字面上要对得中功能名字里一个少见的词，或简介里两个；只对中“letter、notice”这种到处都有的不算。认不出就不猜。 */
export function meantInCart(sentence: string, looked: string[]): string | undefined {
  const read = [...new Set(looked)].filter((id) => ALL_FEATURES.some((f) => f.id === id));
  if (read.length === 1) return read[0];
  const { rows, weight } = (built ??= index(ALL_FEATURES as Listed[]));
  const best = nearFeatures(sentence.replace(new RegExp(`\\bcart\\b|\\b${UNDER}\\b`, "gi"), " "), "", 1)[0];
  const row = rows.find((r) => r.f.id === best?.id);
  const rare = [...new Set(words(sentence.replace(new RegExp(UNDER, "gi"), " ")))].filter((w) => weight(w) > 3);
  return row && (rare.some((w) => row.name.has(w)) || rare.filter((w) => row.about.has(w)).length > 1) ? best.id : undefined;
}

/** guess：它猜的名字；said：这个人说过的话，只用来在猜中的几个里分先后。一个字都对不上就不给。 */
export function nearFeatures(guess: string, said = "", most = 4): { id: string; title: string; what: string }[] {
  const { rows, weight } = (built ??= index(ALL_FEATURES as Listed[]));
  const want = [...new Set(words(guess))], story = new Set(words(said));
  return rows
    .map(({ f, name, about }) => {
      const hit = want.reduce((n, w) => n + (name.has(w) ? 2 : about.has(w) ? 1 : 0) * weight(w), 0);
      const fits = [...name].reduce((n, w) => n + (story.has(w) ? weight(w) : 0), 0);
      return { f, score: hit ? hit + fits / 5 : 0 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ f }) => ({ id: f.id, title: f.title, what: f.what }));
}
