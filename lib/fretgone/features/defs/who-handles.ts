import { STEPS } from "@/workers/gmail/who-handles-lines.mjs";
import type { ListedFeature } from "../types";

// 几方互相推的时候，把他们放到同一张单子上，逐行认或不认（2026-12-23，r/HOA ytjx1y：租客被连罚三笔，协会说找房东，租赁公司说找协会）。
// 不限租客：漏水时楼上、楼下、协会、保险公司互相推也用它，各方是谁由用户说。流程和规矩见 workers/gmail/who-handles.mjs 开头。
// 除了租客问业主是谁那一行（workers/gmail/renter-law.mjs，24 个州），不引法条，也不替用户断言该谁办：罚款按租约该谁付，口头问一句他记得租约怎么写就够，写进 background。
export const whoHandles: ListedFeature = {
  id: "who-handles",
  title: "Get everyone to say who handles what",
  what: "When each side says it is someone else's job: one list, a private link for each side (landlord or leasing company, association, neighbor, insurer). On every line they take it with a date or say why it is not theirs, and everyone sees the answers. What no one takes goes back to all of them in one letter.",
  example: "We rent a house and the HOA keeps fining us. The HOA says talk to your landlord, the leasing company says it is between us and the HOA. The yard is missing a tree, nobody gave us a gate code, and we were fined for parking on the street.",
  href: "/who-handles",
  pickNote: "For two or more sides pointing at each other, above all a tenant caught between the landlord or leasing company and the association, or a leak where the neighbor, the association and the insurers each say it is not theirs. When only one side is silent, use the letter to that side.",
  steps: STEPS,
  audience: "both",
  order: 195,
};
