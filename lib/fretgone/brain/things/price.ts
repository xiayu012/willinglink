// 收费：网站现在怎么说的（brain.ts 的 PRICE、app/page.tsx 的收费栏、app/mail-options.tsx 的寄信两项；那边改了这里一起改）。
// 代码里现在没有收款的地方。起因：他问“收不收费”，AI 答不知道（母体 1no8tda 第 4 回合）。
import { MAIL_PRICE } from "@/lib/fretgone/mail/price";
import type { Thing } from "./index";

export const price: Thing = {
  id: "price",
  line: "What it costs them: the first use of each thing we do is free, and we never take payment from a homeowner.",
  page: [
    "Their first use of each feature is free.",
    "After that it stays free while their HOA is on our plan: $1 per unit a month, paid by the HOA for all its units, with unlimited use for every homeowner there. We do not take individual payments. “Recommend to my HOA” on fretgone.com drafts that email to their board.",
    `Certified mail: if they mail a letter themselves, they pay the post office about $10. Us mailing it for them, about ${MAIL_PRICE}, is not open yet.`,
  ],
};
