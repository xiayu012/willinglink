// 选票已经发到手里，要业主答应协会“可以管”某一类人或某一种用法，却没写清管谁、管什么，说明还只讲一边的道理
// （读帖 2026-12-23，r/fuckHOA uqzx3f：度假地小区，选票要业主授权协会“regulate the use of non-family fractionally owned properties and the conduct of
//  fractional owners”；发帖人连 fractional 是指分时度假、合伙买房还是出租都不知道，担心管得没边，也担心把买不起整栋的人挡在外面）。
// 站两边想：公司把一栋房子拆成八份轮流住，邻居等于天天换人，董事会想管有道理；可照这句话，兄弟合买、没结婚的两个人、信托名下的房子都可能算进去，
// 而且业主一票投下去，以后立什么规矩就不用再问他们。所以不争“该不该管”，争的是把字写死：管谁、管什么、现有的户怎么办、以后加规矩要不要再投票。
// 真正扰人的是吵闹、停车、人太多，这些对每一户一样写就行，不必看房子归几个人，这就是给董事会的另一条路。
// 不说选票无效：一边倒的说明各州怎么看没有查过，信里只请重发一张中立的，并问已经寄回的票怎么算。
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ');

const SHARED = /\b(fraction\w*|time-?shares?|co-?own\w*|shared owner\w*|interval)\b/i;
const FAMILY = /\b(non-?family|family|families|related|relatives?)\b/i;
const OPEN = /\b(regulat\w*|control|restrict\w*|reasonabl\w*|conduct|appropriate|as (?:it|the board) (?:sees|deems|determines)|may adopt|from time to time|authori[sz]e\w*|allowed to)\b/i;
const RENT = /\b(rent\w*|leas\w*|tenants?|short-?term|guests?)\b/i;

/** 这句话没写清的，逐条问出来。 @param {string} clause @returns {string[]} */
export function vagueQuestions(clause) {
  const c = t(clause);
  return [
    ...(SHARED.test(c) ? ['Which homes are meant. Is it a home that a company sells in shares and that strangers use in turn, or also two friends who bought together, brothers and sisters who inherited, a trust or a small company? Does it cover timeshares and rentals?'] : ['Which homes and which people are meant, with a definition of each term.']),
    ...(FAMILY.test(c) ? ['Who counts as family. An unmarried couple, in-laws, cousins, godparents?'] : []),
    ...(!SHARED.test(c) && RENT.test(c) ? ['Whether it covers long leases, guests who do not pay, and family who stay while the owner is away.'] : []),
    ...(OPEN.test(c) || !c ? ['What the board could do with this power: limit days or the number of people, ask for approval, charge fees or fines? Please write the limits into the text.'] : []),
    'Whether the board could add more rules under it later without asking the owners again.',
    'What happens to homes that are owned or used this way today, and to an owner who sells.',
  ];
}

/** 董事会想管的多半是扰民；给它一条不看房子归谁的路。 */
export const conductInstead = (/** @type {string} */ clause) => (SHARED.test(t(clause)) || RENT.test(t(clause)) || /\bconduct\b/i.test(t(clause))
  ? 'If the real concern is noise, parking or too many people at once, a rule on that which is the same for every home may solve it, whoever owns the home.'
  : '');

/** 选票已经发出去时，换掉“投票前改稿”的那几条。 */
export const ballotOutAsks = (/** @type {{ slanted?: boolean }} */ { slanted = false }) => [
  'Withdraw this ballot and send a new one with the finished text. If the board will not, tell every owner before the last day to vote what the words mean.',
  'Tell us what happens to ballots already sent in, and let owners who voted change their vote.',
  ...(slanted ? ['Send the new ballot with neutral wording. The question goes on the ballot; the reasons for and against go on a separate page, with the same space for each.'] : []),
];

/** 说过“这句话没写清楚 / 说明一边倒 / 票已经发了”。只看他说选票、表决的那几句。 */
export function ballotSaid(/** @type {string} */ said) {
  const x = String(said || '');
  if (!/\b(ballots?|proxy|proxies|vote|voting)\b/i.test(x)) return {};
  return {
    ballotOut: /\b(sent (?:out|us|me)|mailed|received|got|came with|handed out|e-?mailed)\b[^.!?]{0,40}\b(ballots?|prox(?:y|ies))\b/i.test(x),
    slanted: /\b(ballot|proxy|wording|worded|letter|notice)\b[^.!?]{0,80}\b(biased|slanted|one-?sided|leading|loaded|misleading)\b|\b(biased|slanted|one-?sided|loaded|misleading)\b[^.!?]{0,30}\b(ballot|wording|information|language|question|explanation)\b/i.test(x),
    vague: /\b(vague|unclear|undefined|not defined|ambiguous)\b|\b(?:doesn'?t|does not|don'?t|do not|never|not) (?:say|define|explain|specify)\b|\bdon'?t (?:even )?know (?:the (?:exact )?definition|what (?:it|that|this) (?:means|covers))\b/i.test(x),
  };
}
