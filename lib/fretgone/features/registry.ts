import type { Field, Form } from "@/lib/fretgone/open/form-chat";
import { LISTED, MANIFESTS } from "./defs";
import type { Answers, FeatureManifest } from "./types";

// 从说明书生成别处要用的各种形状。别处不直接读说明书的细节，只用这里给的东西。

export const manifestById = (id: string) => MANIFESTS.find((m) => m.id === id);
export const hrefOf = (m: FeatureManifest) => `/#${m.id}-preview`;
/** 埋点里的功能名：连字符换成下划线（和早先手写的功能保持同一种叫法）。 */
export const flowOf = (m: FeatureManifest) => m.id.replace(/-/g, "_");
export const subjectOf = (m: FeatureManifest, a: Answers, ref = "") => (typeof m.subject === "string" ? m.subject : m.subject(a, ref));

/** 全部功能，按 order 排（没写 order 的说明书功能排在后面，彼此按编号）。 */
export const ALL_FEATURES: { id: string; title: string; what: string; href: string; pickNote?: string; example?: string; states?: readonly string[]; hidden?: boolean; audience: "owner" | "board" | "both" }[] = [
  ...LISTED.map((f) => ({ ...f })),
  ...MANIFESTS.map((m) => ({ id: m.id, title: m.title, what: m.what, href: hrefOf(m), pickNote: m.pickNote, example: m.example, states: m.states, hidden: m.hidden, audience: m.audience, order: m.order ?? 1e6 })),
]
  .sort((a, b) => a.order - b.order)
  .map(({ order: _order, ...f }) => f);
export const featureById = (id: string) => ALL_FEATURES.find((f) => f.id === id);

/** 功能清单里的一行：AI 挑功能时看的目录、聊天助手的功能表都用它。 */
export const catalog = () => ALL_FEATURES.map((f) => ({ id: f.id, title: f.title, href: f.href, what: f.what, hidden: f.hidden }));

/** 导购和聊天助手用的栏位表（open/form-chat.ts 的 Form）：问什么、哪些必填、信怎么出。 */
export function toForm(m: FeatureManifest): Form {
  const fields: Field[] = m.fields.map((f) => {
    const base = { key: f.key, about: f.about, required: f.required, requiredWhen: f.requiredWhen, ask: f.ask };
    if (f.kind === "text") return { ...base, kind: "string", free: !f.exact, ...(f.long ? { long: true } : {}) };
    if (f.kind === "choice") return { ...base, kind: "enum", options: f.options.map((o) => o.id) };
    if (f.kind === "choices") return { ...base, kind: "list", options: f.options.map((o) => o.id) };
    if (f.kind === "check") return { ...base, kind: "boolean" };
    return { ...base, kind: "enum", options: [...f.states] };
  });
  // 收件人邮箱：只有用户自己打出来的才算。
  fields.push({ key: "to", about: "email address of the recipient, only if the person typed one", kind: "string" });
  return { id: m.id, title: m.title, fields, build: (v) => ({ subject: subjectOf(m, v), body: m.letter(v) }) };
}
export const manifestForms = () => MANIFESTS.map(toForm);

/** 一个答案给人看的写法：选项显示它的文字而不是内部编号（购物车里的小标签用）。不是选项就原样返回。 */
export function shownValue(id: string, key: string, value: string): string {
  const f = manifestById(id)?.fields.find((x) => x.key === key);
  return (f && (f.kind === "choice" || f.kind === "choices") && f.options.find((o) => o.id === value)?.label) || value;
}
