import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const emergency: ListedFeature = {
  id: "emergency",
  title: "Emergency repairs without a manager",
  what: "Propose a plan to your board; once directors approve, our AI calls the approved vendor when an owner reports.",
  example: "Our building has no manager, and on Tuesday, April 2, a pipe burst in the garage at Pinecrest Condominiums in Tucson, Arizona, and it took nearly three hours to find anyone to shut the water off. I want the board to approve a plan with one licensed plumber on call, with a repair cap of $2,500 per incident without a separate vote. I'd like the plan on the agenda for the May 14 meeting. My name is Samuel Okafor, 1180 East Ridge Road, Pinecrest Condominium Association.",
  href: "/#emergency-plan-preview",
  audience: "owner",
  order: 150,
};
