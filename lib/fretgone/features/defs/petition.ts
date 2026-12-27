import type { ListedFeature } from "../types";

// 2026-12-23 起多一种“赢下董事会选举”（workers/gmail/election-votes.mjs、proxy-rules.mjs）：候选人签参选报名书；邻居在链接页说亲自来、签委托票还是寄选票；
// 按户分开数“签好的委托票在手”和“只是答应”，会前自动催；人数不够改期后接着数。亚利桑那、加州、内华达、佛州公寓、伊利诺伊 HOA 选董事不能用委托票，改催寄选票；
// 明尼苏达、北达科他、俄亥俄要章程允许才行。每个州的条文和开会人数默认值都在 proxy-rules.mjs，2026-12-23 查过全部辖区。
// 2026-12-24 加“对一项提案凑票”（workers/gmail/proposal-vote.mjs，涨会费、改章程）：从开会日期倒排，委托票由邻居自己勾赞成或反对，另给撤回旧委托票的表。
// 只在读过原文的俄勒冈、纽约（非营利公司）引条文，别处先问文件许不许委托票。
// 2026-12-27：联名交上去、董事会到期不发通知时业主自己召集（workers/gmail/self-call.mjs、owner-call.mjs）；条文原句在 law-sweeps/owners-call-meeting.mjs。
// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const petition: ListedFeature = {
  id: "petition",
  title: "Remove directors or call a vote",
  what: "Remove board members, make the board call an owners' meeting, win a board election by collecting signed proxies or ballots until enough homes take part, count signed proxies for or against a dues increase or rule change before the meeting date, or send a letter many owners sign.",
  example: "My name is Gregory Booker, and I live at 2601 Heron Bay Road in Grand Rapids, Michigan, in the Heron Bay Condominium Association. Two board directors have ignored repeated complaints about the unpaid pool maintenance, so I'm gathering owner signatures to remove them. I also want the board to call an owners' meeting so the whole community can vote on the change.",
  href: "/#special-meeting-preview",
  audience: "owner",
  order: 100,
};
