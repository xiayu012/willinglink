// 几只手在购物车里的卡（jimmy 2027-01-01：“我们购物车都叫做购物车了，当然要放进很多东西了”，没定过上限）。
// 网页上挑功能那一步挑中的、动手那一步伸了手还差东西的，都摆成一张卡；点“开始”发“Yes, please: 标题”，AI 照着去动那只手。
import type { BrainReply, CartItem } from "./brain";

const CARDS: Record<string, { en: [string, string]; zh: [string, string] }> = {
  open_claim: {
    en: ["Open a claim file for the damage", "Keeps your evidence, helps put an amount on it, and writes to the association only after you say yes."],
    zh: ["开索赔案卷", "证据存在一处，帮您估出金额；您点头之后才写给协会。"],
  },
  photo_record: {
    en: ["Start a dated photo record", "We email you a private link; each photo from your phone is saved with the time."],
    zh: ["开始拍照存证", "链接发到您邮箱，手机拍的每张照片自动记下时间。"],
  },
  ask_people: {
    en: ["Ask neighbors on a private link", "Each one answers, signs or writes on their own link; we count, remind and bring it back. Nothing goes out until you say yes."],
    zh: ["问邻居、收签名", "每人一条自己的链接，回答、签名或写话；我们统计、催、把结果带回来。您点头之前什么都不发。"],
  },
  call_board_meeting: {
    en: ["Hold an online board meeting on the bank account", "Directors vote on who can sign on and view the account, then you get the papers for the bank. No director hears from us until you confirm."],
    zh: ["开董事会改银行签字人", "董事表决谁能签字、谁能查看账户，之后拿到交给银行的文件。您确认之前不联系任何董事。"],
  },
};
export const HAND_IDS = Object.keys(CARDS);

/** 卡上只用固定的字：挑功能那一步现写的那句会说出手做不到的事（2027-01-01 自测：自己的拍照记录被说成“邻居也能补充”）。 */
export function handCard(id: string): CartItem {
  const { en: [title, what], zh: [cn, cnWhat] } = CARDS[id];
  return { id, title, what, zh: { title: cn, what: cnWhat } };
}

/** 手真办起来了（链接寄出、草稿等他点头、早就开着）。差东西、被挡下的不算。 */
export const startedHand = (out: Record<string, unknown>) => out.sent === true || out.already_open === true || Boolean(out.waiting_for) || Boolean(out.sent_to);

/** 把卡接到这一轮的车上；办起来的从车里撤掉。state.cart 记车里有过的和用过的，挑功能那一步不再挑。 */
export function addCards(reply: BrainReply, cards: CartItem[], used: string[]): BrainReply {
  const offers = [...(reply.offers ?? []), ...cards].filter((x, i, all) => !used.includes(x.id) && all.findIndex((y) => y.id === x.id) === i);
  const cart = [...new Set([...(reply.state.cart ?? []), ...offers.map((o) => o.id), ...used])];
  return { ...reply, offers, ...(used.length ? { used } : {}), state: { ...reply.state, ...(cart.length ? { cart } : {}) } };
}
