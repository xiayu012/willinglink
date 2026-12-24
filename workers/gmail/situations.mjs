// 处境知识：“卡上有这个事实，就该多说这一句”。一个事实一组，哪封信用得着就从这里取（2026-12-24：清点出约 2580 处条件句，同一个事实只在被修过的那一封里起作用）。
// 只放句子本身，什么时候加仍由各信按自己的字段判断。新加一句照总纲：合法、对对方公平、不假定对方恶意，没有依据不提钱和后果。

/** 说话的人是租客（判断见 lib/fretgone/features/home-kind.ts 的 isRenter）。 */
export const RENTER = {
  who: 'I rent this home. I am not its owner.',
  /** 问清记在谁头上、业主知道没有。what：如 'each fine was charged'。 */
  whose: (/** @type {string} */ what) => `Tell me whether ${what} to the owner or to me, and when and where the owner was sent notice of it.`,
  copyOwner: 'Send the owner a copy of your reply, and tell me which of these items the association expects the owner to take care of and which it expects of me.',
};

/** 手里有批准：摆出来，附上。 */
export const APPROVAL = {
  dated: (/** @type {string} */ date) => `The approval is dated ${date}. I attach a copy, in case it is not in your files.`,
  boardChanged: 'Board members may have changed since then, but the approval came from the association. I attach a copy.',
};

/** 付过钱：付了不等于认账。what：如 'the $300'；but：如 'my lot must belong or pay'。 */
export const PAID = {
  notAgreement: (/** @type {string} */ what, /** @type {string} */ but) => `I have paid ${what}. Please do not read that as my agreement that ${but}.`,
};

/** 正在过户。 */
export const SALE = {
  payoffAsk: 'A sale is closing. Within 3 business days, give me and the closing agent an itemized payoff that shows the date, the rule and the notice for each charge.',
};

/** 通知怎么到他手里的。 */
export const NOTICE = {
  reached: (/** @type {string} */ how) => `This is how it reached me: ${how}.`,
  howSent: 'Show me how and on what date the notice of the new amount, and each notice that I was behind, was sent to me: by mail, by email or only on a website. If you rely on a website or email, show me where I agreed to get notices that way.',
};
