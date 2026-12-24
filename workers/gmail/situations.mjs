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
  held: 'I have an approval for this. I attach a copy, in case it is not in your files.',
  dated: (/** @type {string} */ date) => `The approval is dated ${date}. I attach a copy, in case it is not in your files.`,
  boardChanged: 'Board members may have changed since then, but the approval came from the association. I attach a copy.',
};

/** 付过钱：付了不等于认账。what：如 'the $300'；but：如 'my lot must belong or pay'。 */
export const PAID = {
  notAgreement: (/** @type {string} */ what, /** @type {string} */ but) => `I have paid ${what}. Please do not read that as my agreement that ${but}.`,
  /** 只说事实、请对方入账和算清；不要求退款。paid：如 '$300 on May 2'。 */
  posted: (/** @type {string} */ paid) => `I paid ${paid}. Please confirm that it was credited to my account, and show how any balance was calculated.`,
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

/** 只有业主能向协会开口的事：租客用了这些功能，信改写给业主，请他去办或同意他代问（2026-12-24：清点发现这些信都按业主口气写）。
 * 只说事实和请求，不替他断言有什么权利，也不说业主或协会做错了。键是功能编号，值接在 “something that I think you, as the owner, may need to do: ” 后面。 */
export const ASK_OWNER = {
  records: 'ask the association for its records',
  'board-election': 'raise how the board election was run',
  'rules-vote': 'question a rule the board changed',
  'assessment-increase': 'ask the board how a dues increase or special assessment was decided',
  'open-meetings': 'ask the board to announce and hold its meetings openly',
  'reserve-study': 'ask the board how it plans to pay for major repairs',
  'change-request': 'ask the association to approve a change to the home',
};

/** 他已经说过的事实带给业主，业主才看得出是什么事：照原话列，不加判断。栏位名 → 这一行的标题。 */
const FACTS = {
  records: { which: 'The records', purpose: 'Why', asked: 'Asked before' },
  'board-election': { when: 'When', rule: 'The rule', said: 'What was said' },
  'rules-vote': { rule: 'The rule', adoptedOn: 'Adopted', facts: 'What happened' },
  'assessment-increase': { oldAmount: 'Old amount', newAmount: 'New amount', period: 'Period', special: 'Special assessment', facts: 'What happened' },
  'open-meetings': { since: 'Since', when: 'When', reason: 'Reason given' },
  'reserve-study': { item: 'What needs repair' },
  'change-request': { details: 'The change', applied: 'Applied', denied: 'Denied', why: 'Reason given', answer: 'Their answer' },
};

export function askOwnerLetter(/** @type {keyof typeof ASK_OWNER} */ id, /** @type {Record<string, unknown>} */ a = {}) {
  const { name = '', home = '' } = a;
  const known = Object.entries(FACTS[id] ?? {}).flatMap(([key, label]) => (typeof a[key] === 'string' && String(a[key]).trim() ? [`- ${label}: ${String(a[key]).trim().replace(/[.\s]+$/, '')}`] : []));
  return [
    'To the owner of the home I rent',
    '',
    `I rent ${String(home).trim() || 'your home'}. I am not its owner. Something has come up with the association that I think you, as the owner, may need to do: ${ASK_OWNER[id]}.`,
    '',
    ...(known.length ? ['Here is what I know so far:', ...known, ''] : []),
    'Could you take this up with the association, or tell me in writing that I may ask on your behalf? I can send you what I have so far.',
    '',
    'Thank you,',
    String(name).trim(),
  ].join('\n').trim();
}

/** 租客自己也能写、但得先说清身份的信：开头称呼之后多这一句。 */
// 提建议、请董事会把一笔开支告诉大家、投诉董事的言行，都不需要是业主。
export const RENTER_LINE = new Set(['violation-response', 'repair', 'exception-request', 'board-proposal', 'expense-discussion', 'board-conduct']);

/** 改建申请里和残疾有关的：租客依联邦公平住房法可以自己向协会提，不转给业主。 */
export const renterMayAskItself = (/** @type {string} */ id, /** @type {Record<string, unknown>} */ a) => id === 'change-request' && (a.disability === true || a.change === 'service' || a.change === 'animal');
// “the other owners”在租客嘴里不成立。
export const withRenterLine = (/** @type {string} */ body) => body.replace('\n\n', `\n\n${RENTER.who}\n\n`).replaceAll('the other owners', 'the owners');

/** 租客报修：对租客负修缮义务的是房东，另给房东一封短信。不引法条。 */
export function landlordRepairNote({ problem = '', firstReported = '', name = '', home = '', date = '' }) {
  const what = String(problem).trim().replace(/[.\s]+$/, '');
  const first = String(firstReported).trim().replace(/[.\s]+$/, '');
  return [
    'To my landlord',
    '',
    `I rent ${String(home).trim() || 'your home'}. I am sending the association a written request dated ${date} for a repair${what ? `: ${what}` : ''}.${first ? ` I first reported it: ${first}.` : ''}`,
    '',
    'Could you follow up with the association too? And how should we handle this until it is repaired?',
    '',
    'Thank you,',
    String(name).trim(),
  ].join('\n').trim();
}
/** 和钱有关、付过了就该写明的信。 */
export const PAID_LINE = new Set(['account-dispute', 'fine-dispute', 'violation-response', 'assessment-increase']);
/** 放在最后那段“请回复”之前；没有那一段就放在署名前。信里已经写了这笔钱付过，就不重复。 */
export function withPaidLine(/** @type {string} */ body, /** @type {string} */ paid) {
  const amount = paid.split(' ')[0];
  const parts = body.split('\n\n');
  if (parts.some((p) => p.includes(amount) && /\bpaid\b/i.test(p))) return body;
  let at = parts.findLastIndex((p) => /^(?:Please reply|Thank you)/.test(p));
  if (at < 0) at = parts.length - 1;
  parts.splice(at, 0, PAID.posted(paid));
  return parts.join('\n\n');
}

/** 正在卖房、知道过户日：只说事实和请求，不写法律期限。 */
export const CLOSING_LINE = { ids: new Set(['fine-dispute', 'records', 'assessment-increase', 'repair']), text: (/** @type {string} */ date) => `I am selling this home and closing is set for ${date}. Please answer in writing before then.`, dup: (/** @type {string} */ p) => /\bclosing\b/i.test(p) };

/** 放在最后那段“请回复”之前；没有那一段就放在署名前。信里已经写过这件事就不重复。 */
export function withPara(/** @type {string} */ body, /** @type {string} */ text, /** @type {(p: string) => boolean} */ said) {
  const parts = body.split('\n\n');
  if (parts.some(said)) return body;
  let at = parts.findLastIndex((p) => /^(?:Please reply|Thank you)/.test(p));
  if (at < 0) at = parts.length - 1;
  parts.splice(at, 0, text);
  return parts.join('\n\n');
}

/** 通知怎么到他手里的：只照实说。 */
export const REACHED_LINE = { ids: new Set(['fine-dispute', 'violation-response']), text: (/** @type {string} */ how) => NOTICE.reached(how), dup: (/** @type {string} */ p) => /how it reached me/i.test(p) };

/** 手里有批准。 */
export const APPROVED_LINE = { ids: new Set(['fine-dispute']), text: (/** @type {string} */ _said) => APPROVAL.held, dup: (/** @type {string} */ p) => /I have an approval|approval is dated|I attach a copy/i.test(p) };

/** 之前问过没回：只照实说。 */
export const ASKED_LINE = { ids: new Set(['account-dispute', 'assessment-increase', 'rules-vote', 'exception-request', 'fine-dispute']), text: (/** @type {string} */ when) => `I asked about this before, on ${when}, and have not had an answer.`, dup: (/** @type {string} */ p) => /I asked|have not (?:had|received) (?:an?|any) (?:answer|reply|response)/i.test(p) };

/** 手里有证据：只说有。 */
export const EVIDENCE_LINE = { ids: new Set(['violation-response', 'fine-dispute', 'repair', 'account-dispute']), text: (/** @type {string} */ what) => `I have ${what} and can send copies.`, dup: (/** @type {string} */ p) => /I have (?:dated )?(?:photos|pictures|video|the emails|the receipts)|can send (?:copies|photos)|I attach/i.test(p) };

/** 进了催收：只照实说。 */
export const COLLECTOR_LINE = { ids: new Set(['fine-dispute']), text: (/** @type {string} */ who) => `${who} has contacted me about these amounts.`, dup: (/** @type {string} */ p) => /collection agency|has contacted me/i.test(p) };
