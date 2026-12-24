// 业主写信董事会从来不回：哪些州的法律规定董事会必须在期限内书面答复（2026-12-23，帖子 1q6wn3x：佛州公寓，发出去的邮件从来没人回）。
// 都是人读过的原文：
//   佛州 §718.112(2)(a)2（只管住宅公寓；挂号信；30 天；不答复的，以后因此事打官司收不回律师费；章则可以限每户 30 天一封）。
//   华盛顿 RCW 64.90.715、64.34.510、64.38.185（2026 c 128；三章条文一样；挂号信；30 天，可因董事会例会、复杂问题或咨询律师延长；胜诉方收律师费）。
//   康州 §47-278(d)（业主书面要求听证：30 天内排期，45 天内开，听证后 30 天内书面决定；不必挂号）。
//   内华达 NRS 116.31087（投诉董事会违法违章：10 个工作日内回执，业主书面要求就上下次例会议程）。
//   伊州 765 ILCS 615/35（协会必须有书面投诉办法，最终决定要书面、180 天内、标明 final；2029-01-01 失效）。
//   弗州 §54.1-2354.4（协会必须有投诉程序并照办）；路州 La. R.S. 9:1141.50（协会必须有处理书面投诉的合理程序，没有期限）。
// 查全美的记录在 law-sweeps/owner-inquiry.mjs。罗得岛 2026 S 3094 有同样内容，但只是议案，没有通过，不写。
const WA = 'Under RCW 64.90.715, 64.34.510 or 64.38.185, whichever governs this community, an association must respond in a record to an owner\'s written inquiry sent by certified mail within 30 days after receiving it, with a substantive response or notice that more time is reasonably necessary. In a proceeding that arises out of the inquiry, the prevailing party recovers reasonable attorneys\' fees and costs.';
export const INQUIRY = {
  Florida: {
    condo: true, certified: true,
    law: 'If this is a condominium: under Fla. Stat. §718.112(2)(a)2, when a unit owner of a residential condominium sends the board a written inquiry by certified mail, the board must respond in writing within 30 days after receiving it: with a substantive response, or with notice that it has asked for a legal opinion or for advice from the state division. A board that does not give the substantive response that section requires cannot recover its attorney fees and costs in a later case arising out of the inquiry.',
    step: 'Florida condominium boards must answer an inquiry sent by certified mail within 30 days after they receive it. An email does not start that clock. The association may limit each unit to one inquiry in 30 days, so put every question in this one letter.',
  },
  Washington: {
    certified: true, law: WA,
    step: 'Washington associations must answer an inquiry sent by certified mail within 30 days after they receive it, or say why they need more time. An email does not start that clock. The association may limit each home to one inquiry in 30 days, so put every question in this one letter.',
  },
  Connecticut: {
    law: 'If my question concerns a right or duty under the Common Interest Ownership Act, the declaration or the bylaws, please also treat this letter as my written request for a hearing before the executive board under Conn. Gen. Stat. §47-278(d). The association must schedule it within 30 days after receiving the request, hold it within 45 days, and send the board\'s written decision within 30 days after the hearing ends.',
    step: 'In Connecticut this letter also asks for a hearing before the board. It must be held within 45 days after they receive the letter, with a written decision within 30 days after it ends.',
  },
  Nevada: {
    law: 'If this letter raises a violation of NRS chapter 116 or of the governing documents by the board, please treat it as a written complaint under NRS 116.31087: acknowledge it within 10 business days, and place its subject on the agenda of the next regularly scheduled board meeting, as I request here.',
    step: 'In Nevada, a written complaint that the board broke the law or the governing documents must be acknowledged within 10 business days and, because this letter asks for it, put on the next regular meeting agenda.',
  },
  Illinois: {
    law: 'Under 765 ILCS 615/35, an association covered by that section must have a written policy for resolving owners\' complaints, make it available on request, and give a final determination in writing, marked "final", within 180 days after receiving the complaint. Please send me that policy and its complaint form, and treat this letter as my complaint if the matter is not settled by your answer.',
    step: 'In Illinois the letter also asks for the association\'s written complaint policy. A covered association must give a written final determination within 180 days.',
  },
  Virginia: {
    law: 'Under Va. Code §54.1-2354.4, each association must have reasonable procedures for resolving written complaints from its members and must follow them. Please send me those procedures and the complaint form, so that I can use them if this letter does not settle the matter.',
    step: 'In Virginia the letter also asks for the association\'s complaint procedure. File that form if the answer does not come: it leads to a final decision, and an adverse one can go to the state ombudsman within 30 days.',
  },
  Louisiana: {
    law: 'If this association is governed by the Louisiana Homeowners Association Act, La. R.S. 9:1141.50 requires it to establish reasonable procedures for addressing and resolving written complaints from lot owners. Please send me those procedures.',
    step: 'In Louisiana the letter also asks for the association\'s procedure for written complaints. State law sets no number of days for the answer.',
  },
};
export const INQUIRY_STATES = Object.keys(INQUIRY);

/** 这个州、这种房子有没有。说了不是公寓就不用只管公寓的那条。 @param {{state?: string, notCondo?: boolean}} a */
export function inquiryRule({ state = '', notCondo = false }) {
  const r = /** @type {Record<string, {condo?: boolean, certified?: boolean, law: string, step: string}>} */ (INQUIRY)[state];
  return r && !(notCondo && r.condo === true) ? r : null;
}
/** 挂号信才开始计时的州（佛州公寓、华盛顿）。 @param {{state?: string, notCondo?: boolean}} a */
export const mustCertify = (a) => inquiryRule(a)?.certified === true;

/** 一段话里有好几个问题就拆开编号。 @param {string} x @returns {string[]} */
export function splitQuestions(x) {
  const parts = String(x ?? '').split(/\n+|(?<=\?)\s+/).map((p) => p.replace(/^\s*(?:[-•*]|\d{1,2}[.)])\s*/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  return parts.map((p) => (/[.!?]$/.test(p) ? p : `${p}.`));
}

/** 他说过在等答复、没听到决定。 @param {string} said */
export function waitingSaid(said) {
  return boardNeverAnswers(said) || /\b(no (decision|answer|response|reply)|haven['’]?t heard|have not heard|still waiting|not (yet )?(heard|decided|responded|answered)|never (heard back|answered|responded))\b/i.test(String(said ?? ''));
}

/** 他说过写信、发邮件没人回（要是他自己去问的，不是董事会不理别人）。 @param {string} said */
export function boardNeverAnswers(said) {
  const s = String(said ?? '').replace(/[\u2018\u2019]/g, "'");
  return s.split(/(?<=[.!?。！？])\s*|\n+/).some((c) => /\b(e-?mails?|e-?mailed|letters?|messages?|questions?|wrote|written|asked|requests?|calls?|called)\b/i.test(c)
    && /\b(never|not|no|nobody|no one|don't|doesn't|didn't|won't|haven't|hasn't|without|ignor\w+)\b.{0,40}\b(answer\w*|respon\w+|repl\w+|ignor\w+|heard back)\b|\b(ignor(?:e|es|ed|ing)) (?:me|us|my|our|all|every|the (?:e-?mails?|letters?|questions?))\b|\bunanswered\b/i.test(c))
    || /(邮件|信|问题)[^。\n]{0,12}(没人回|不回|没回|不理|没有答复)/.test(s);
}
