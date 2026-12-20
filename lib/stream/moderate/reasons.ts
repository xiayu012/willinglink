/** 举报的原因。浏览器和服务器共用；写法存进库里，不要改已有的。 */
export const REASONS = {
  sexual: "Sexual or nude",
  minor: "Involves someone under 18",
  intimate: "A private or intimate picture of me, real or fake",
  impersonation: "Fake picture of a real person",
  copyright: "Uses my work without permission",
  other: "Something else",
} as const;
export type Reason = keyof typeof REASONS;

export const isReason = (v: unknown): v is Reason =>
  typeof v === "string" && Object.hasOwn(REASONS, v);
