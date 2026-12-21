import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const adr: ListedFeature = {
  id: "adr",
  pickNote: "Only after a written request or letter to the association has already failed, or they ask for this by name; not as a first step.",
  title: "Start ADR (mediation)",
  what: "Request alternative dispute resolution, such as mediation.",
  example: "My name is Marcus Delgado, and I live at 2207 Saguaro Pass in Austin, Texas, in the Saguaro Pass HOA. The association billed me a $1,850 special assessment for the entrance landscaping on April 12, and I think it was approved without proper notice. I'd like to request mediation to resolve this before it goes any further.",
  href: "/#adr-preview",
  // 页面（app/idr-intake-preview.tsx 的 adrLaws）只支持这些州；registry.test.ts 会核对两边一致。
  states: ["California", "Delaware", "New Jersey", "Hawaii", "Colorado", "Texas", "Washington"],
  audience: "owner",
  order: 20,
};
