// IDR / ADR 申请信的正文（2026-12-21 逐封读信后从 app/idr-intake-preview.tsx 搬出来，才好写测试）。
// 法条原文 2026-12-21 读过：
// - 加州 §5910(a)(c)(g)：书面提出即可，协会必须参加，不收费；协会没有自己的程序时用 §5915：不得拒绝、指派一名董事。
// - 加州 §5935(a)：ADR 的 Request for Resolution 必须写明争议是什么、请求 ADR、对方收到后 30 天内不答复视为拒绝。
//   原来的信三样缺两样，还写成 14 天，拿去法院不算数。
// - 特拉华 29 Del. C. §2544(8)：协会须照书面投诉程序处理业主的投诉；25 §81-417(b)、华盛顿 §64.90.685(2)：双方同意才走 ADR。
// - 科罗拉多 §38-33.3-124(1)(b)：协会须有书面的争议处理政策，业主要就得给；(2)(a) 双方同意可调解。
// - 德州 §209.007(e)：业主或协会可以用 ADR。新泽西 §45:22A-44(c)：须有诉讼以外的争议处理程序。
// - 夏威夷 §514B-161：只核到标题“Mediation”，只管公寓，所以不加任何细节。

/** 没填时留在信里给业主改的那一处。 */
export const DISPUTE_BLANK = "[describe the dispute in a sentence or two, with dates]";

const ASKS: Record<"idr" | "adr", Record<string, string>> = {
  idr: {
    California:
      "When a member asks for this in writing, the association must take part, and I may not be charged a fee (Civil Code §5910). If the association has no procedure of its own, Civil Code §5915 applies: the association may not refuse to meet and confer, and the board names a director to meet with me.\n\nPlease respond within 14 days with the name of that person and times to meet. If I receive no response, I intend to pursue ADR under California Civil Code §5935, if applicable.",
    Delaware:
      "Please handle this under the association's written complaint procedure, and send me a copy of that procedure. Please respond within 14 days and let me know the next steps.",
  },
  adr: {
    California:
      "This is a Request for Resolution under Civil Code §5935. You are required to respond within 30 days of receipt, or the request will be deemed rejected.\n\nPlease tell me in writing whether the association accepts, and which form it prefers, such as mediation.",
    Colorado:
      "Please also send me the association's written policy for addressing disputes with owners. Please respond within 14 days and let me know the next steps.",
  },
};

export function disputeLetter(mode: "idr" | "adr", state: string, law: string): string {
  const name = mode === "idr" ? "Internal Dispute Resolution (IDR)" : "Alternative Dispute Resolution (ADR)";
  return [
    "Dear HOA,",
    `I'm formally requesting ${name} under ${law}.`,
    `What this is about: ${DISPUTE_BLANK}`,
    "I've engaged WillingLink to handle communications regarding this dispute on my behalf. Please direct further correspondence to WillingLink and keep me copied.",
    `I also ask the board to authorize WillingLink to coordinate communications between us. Please confirm whether the board agrees and identify the board member or other authorized representative handling this ${mode.toUpperCase()} request.`,
    ASKS[mode][state] ?? "Please respond within 14 days and let me know the next steps.",
    "Thank you,\n[your name and address]",
  ].join("\n\n");
}
