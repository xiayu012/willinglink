import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const petition: ListedFeature = {
  id: "petition",
  title: "Remove directors or call a vote",
  what: "Remove board members, make the board call an owners' meeting, or send a letter many owners sign.",
  example: "My name is Gregory Booker, and I live at 2601 Heron Bay Road in Grand Rapids, Michigan, in the Heron Bay Condominium Association. Two board directors have ignored repeated complaints about the unpaid pool maintenance, so I'm gathering owner signatures to remove them. I also want the board to call an owners' meeting so the whole community can vote on the change.",
  href: "/#special-meeting-preview",
  audience: "owner",
  order: 100,
};
