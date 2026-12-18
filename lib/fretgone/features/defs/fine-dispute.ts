import { FINE_STATES, fineRule } from "@/workers/gmail/fine-dispute-states.mjs";
import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const fineDispute: ListedFeature = {
  id: "fine-dispute",
  title: "Dispute an HOA fine",
  what: "Make the board show the rule and give you the hearing your state requires.",
  example: "I'm Angela Okafor at 765 Cedar Hollow Road in Tucson, Arizona, and our HOA is Cedar Hollow Homeowners Association. On September 14 I received a $250 fine for my fence color, but I was never shown the rule it supposedly breaks and no hearing was offered. I want the board to show me the written rule and give me the hearing that Georgia law requires before the fine stands.",
  href: "/#fine-dispute-preview",
  // 法律上有罚款听证这回事的州才给信（其余州页面只显示说明，jimmy 2026-12-09）。直接从州表算，不另抄一份。
  states: (FINE_STATES as string[]).filter((s) => !fineRule(s, "hoa").none),
  pickNote: "Only for a fine or a violation notice; a towing charge or a fee on the account is not a fine.",
  audience: "owner",
  order: 50,
};
