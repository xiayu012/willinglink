// “这个 HOA 凭什么管我 / 我必须加入付费吗”（2026-12-17，覆盖地图缺口：HOA 是否有效、是否必须加入约 270 个帖子）。
// 业主写给 HOA（董事会或管理公司）：请出示它对这套房产的权力来源——已登记的契约/声明（带登记号）、
// 我这套房的地块在其范围内的依据、协会成立文件、征收费用的授权条款和算法、已存在的欠款的明细。
// 不引任何法条（没读过），也不替业主下“不用交”的结论；只要求书面出示，并请求在出示前不记录留置权、不转催收。
// 信不留 [方括号]，没填的整句省掉。
import { PAID } from './situations.mjs';
import { amountText, greeting } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const AUTH_DAYS = 14;
const clean = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
/** “privacy fence”补成“a privacy fence”，已经有冠词或复数的不动。 */
const noun = (x) => { const s = clean(x).replace(/^(?:to\s+)?(?:put(?:ting)? up|build(?:ing)?|install(?:ing)?|add(?:ing)?)\s+/i, ''); return !s || /^(?:a|an|the|my|our|new|two|three|\d+)\b/i.test(s) || /s$/i.test(s) ? s.replace(/^my\b/i, 'a').replace(/^new\b/i, 'a new') : `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s[0].toLowerCase()}${s.slice(1)}`; };
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US')}` : '';
};

// 2026-12-23，r/HOA 1gprgh9（弗州）：八十年代的开发商登记过一份限制，没有公共区域，所以从没成立协会；一群邻居自己开会、收一百块，
// 会议纪要写着权力还在开发商手里、他不想管、愿意转给他们。业主正要立围栏。
// 找那群人批没有用，还等于承认他们管得着；说得清这块地现在归谁管的是开发商，趁他还没转手，请他书面批这一处改动，并在转手前告诉各业主。
// 不写“批了就谁也动不了”：别的业主有时也能自己依登记的限制起诉。开发商不欠谁一个答复，所以只问他手里有的、签个名就行的。
export function authorityHolderLetter({ holder = '', plan = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const who = String(holder ?? '').trim();
  const what = noun(plan);
  const group = clean(hoaName) || 'a group of neighbors';
  return [
    who ? greeting(who) : 'To the developer who recorded the restrictions on our subdivision,',
    '',
    `I own ${clean(home) || 'a home'} in the subdivision you developed. I understand that you recorded a declaration of restrictions for it and that you still hold the rights under it.`,
    ...(what ? [`I plan to put up ${what}, and I want to settle this with the person who holds the rights before I build.`] : []),
    '',
    `Please tell me in writing, by ${addDays(today, AUTH_DAYS)}:`,
    ...[
      'Do you still hold the rights under the declaration, including any right to approve changes to a home or to enforce the restrictions? If you have handed any of them over, please send me the signed document and its recording number.',
      'What are the recording number, date and county of the declaration and of any amendment?',
      ...(what ? [`Do you approve ${what} on my lot, or does the declaration not require your approval? A short signed letter that names my address is enough. If you need a drawing first, tell me and I will send it.`] : []),
      `If ${group} or anyone else asks you to hand over or change any of these rights, will you first tell every owner in writing, so that owners can say whether they would rather have the restrictions kept, changed or released?`,
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    'If you would rather not be involved any more, a short signed answer is all I need.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

// 读帖 2026-12-23（r/HOA 14wwzv0，密歇根）：刚买十英亩，隔壁夫妻收每年 50 块会费，州的登记里查不到这个协会，好几年没开会，登记过的只有建房限制。
// 查不到登记不等于没成立过（协会可以不注册），网站却替她写“据我所知这里从没成立过协会”；五十块、隔壁邻居，又写“不得记录留置权、按有争议处理”。
// 这件事什么时候算完：十几户都知道这到底是个什么组织，要么照规矩办起来，要么说明是自愿的，要么散掉。夫妻俩答得了一半，另一半在其他业主手里，所以另有一封给邻居。
/** 他真说了“从没成立过”，不是“我怀疑”“查不到”。 */
export const saidNeverSetUp = (/** @type {string} */ said) => /\b(?:never|not)\b[^.!?\n]{0,25}\b(?:set up|established|formed|created|incorporated|existed)\b|\bno (?:hoa|homeowners['’]? association|association)\b[^.!?\n]{0,20}\b(?:was|has|ever|exists?)\b|\b(?:just|only|really) (?:a|an) (?:informal |voluntary |unofficial )?group of (?:neighbors|owners)\b/i.test(said);
/** 他去州的登记里查过，查不到。 */
export const notInRegister = (/** @type {string} */ said) => /\b(?:can['’]?t|cannot|can not|could not|couldn['’]?t|did not|didn['’]?t|unable to)\b[^.!?\n]{0,15}\bfind\b[^.!?\n]{0,60}\b(?:secretary of state|state['’]?s? (?:business )?(?:website|site|register|registry|records)|business (?:website|register|registry|search)|sunbiz|registered)\b|\b(?:is|was) ?n['’]?o?t registered (?:with|at) the (?:state|secretary)/i.test(said);
/** 登记的那份里没有会费、没有协会，只有建房限制。 */
export const onlyRestrictions = (/** @type {string} */ said) => /\b(?:all (?:that )?it (?:has|says|covers)|only (?:has|contains|covers|lists)|just (?:has|contains|lists))\b[^.!?\n]{0,30}\b(?:building )?restrictions\b|\b(?:recorded|document|declaration|deed)\b[^.!?\n]{0,60}\b(?:says nothing|no mention|does ?n['’]?o?t (?:mention|say anything))\b[^.!?\n]{0,30}\b(?:dues|association|hoa)\b/i.test(said);
export const paidDues = (/** @type {string} */ said) => /\b(?:I|we)(?: did| have| had|['’]ve)?(?: to)? (?:already )?(?:paid|pay|write|wrote|sent)\b[^.!?\n]{0,30}\b(?:dues|check|\$\s?\d+)/i.test(said);

// 读帖 2026-12-23（r/fuckHOA wh8w0q）：住了二十五年从没有协会，2019 年几户邻居自己成立一个，寄来一份谁都没签过的 1991 年限制，没选举，
// 拆了门口的墙要每户七百，又要罚停了十三年的船。网站除了问凭什么收钱，另写一封“请把我的船这条规矩改一改”：等于先认了它管得着。
// 登记过的旧限制，没签过也可能管得着这块地；所以真正要问的是：旧文件登没登记、有没有点名一个协会、这个新成立的协会怎么接到那些权力、谁选的董事。
// 这件事什么时候算完：每一户都看到登记件（或看到没有），该撤的通知撤了；真有权的，业主自己选一次董事。所以另有一封给每一户。
/** 他住进来时没有协会，后来几户邻居自己成立了一个。开发商还没交房的新小区不算。 */
export const hoaStartedLater = (/** @type {string} */ said) => {
  const formed = /\b(?:neighbou?rs?|residents?|homeowners|owners|people|families|group|couple|they|someone)\b[^.!?\n]{0,60}\b(?:formed|set|started|created|incorporated|established|revived|reactivated|resurrected)\b[^.!?\n]{0,40}\b(?:hoa|association|one up|non-?profit)\b|\b(?:hoa|association)\b[^.!?\n]{0,30}\b(?:was|got|were) (?:just |only |recently |suddenly )?(?:formed|set up|started|created|incorporated|established|revived|reactivated|resurrected)\b/i;
  const none = /\b(?:never|no|wasn['’]?t|was not|without)\b[^.!?\n]{0,25}\b(?:hoa|homeowners['’]? association|association)\b|\b(?:hoa|association)\b[^.!?\n]{0,20}\b(?:never existed|did ?n['’]?o?t exist)\b/i;
  return formed.test(said) && none.test(said) && !/\b(?:developer|builder) (?:is )?(?:still|building|selling|controls)\b/i.test(said);
};
/** 董事没人选过。 */
export const nobodyVoted = (/** @type {string} */ said) => /\bself[- ]appointed\b|\bappointed (?:themselves|himself|herself)\b|\b(?:nobody|no one|none of us|we never|never) (?:ever )?(?:voted|elected)\b|\b(?:no|never (?:had|held|have had) an?|without an?|(?:did ?n['’]?o?t|did not) (?:hold|have) an?y?) elections?\b|\b(?:were|was) (?:never|not) elected\b/i.test(said);

/** 给其他业主的一封：不指责谁，问手里有什么纸、想怎么办，答案再发给每一户（包括管事的两位）。 */
export function neighborsLetter({ newGroup = false, rule = '', forWhat = '', amount = '', hoaName = '', name = '', home = '' }) {
  const amt = money(amount) || amountText(amount).replace(/(?:\s+in)?\s+(?:dues|fees?|assessments?)$/i, '');
  if (newGroup) {
    rule = ruleAtHome(rule);
    const asks = [...(amt ? [`asks every home for ${amt}${clean(forWhat) ? ` for ${clean(forWhat)}` : ''}`] : []), ...(clean(rule) ? [`has written to me about ${clean(rule)}`] : [])];
    return [
      'To the other owners in our neighborhood', '',
      `Some owners have set up an association for our homes${clean(hoaName) ? `, ${clean(hoaName)}` : ''}.${asks.length ? ` It ${asks.join(' and ')}.` : ''} I have asked it in writing for the recorded document that gives it power over our homes. The answer matters to all of us, so I would like us to look at it together.`, '',
      'Please tell me:',
      '1. Do your deed, title insurance or closing papers list a declaration of covenants or name an association? If so, please send me that page or its recording number.',
      `2. Were you ever invited to vote for its directors${amt ? `, or asked before the ${amt} was decided` : ''}?`,
      '3. Have you paid, or received a notice, a fine or a lien warning?',
      '4. What would you like from here: a voluntary group, a properly set up association with directors we all elect, or no association?', '',
      'I am not accusing anyone. Shared places need someone to look after them, and I would like all of us to decide how that is done and who pays.', '',
      'I will send every owner, including those who set it up, the papers I receive and how people answered question 4. Please reply even if you have no papers.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  return [
    hoaName ? `To the owners in ${clean(hoaName)}` : 'To the other owners in our neighborhood', '',
    'I would like to understand how our association was set up and what it can do. I am asking every owner, because one of you may have the papers.', '',
    'Please tell me:',
    '1. Do your deed or closing papers name an association or a duty to pay dues? If so, please send me a copy of that page, or its recording number.',
    `2. Do you pay ${amt ? `the ${amt}` : 'the dues'}, and what do you understand it is for?`,
    '3. What would you like from here: keep it as a voluntary group, set it up properly with a yearly meeting and officers we choose, or end it?', '',
    'I am not accusing anyone. Someone has kept this going, and I would like us to share the work and the decision.', '',
    'I will send every owner what I learn and how people answered question 3, so that we can settle it together. Please reply to me even if you have no papers.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

// rule 要的是家里被说不许的那样东西（a boat in my driveway）。填成修正案、表决、会费、入会时，套进“不许……的条款”不成句，整条不用。
export const ruleAtHome = (rule) => (/\b(?:amend\w*|vot(?:e|es|ed|ing)|annual meeting|dues|assessments?|join(?:ing)?|membership|prox(?:y|ies))\b/i.test(rule ?? '') ? '' : rule ?? '');

export function authorityRequestLetter({ selfAppointed = false, rule = '', since = '', forWhat = '', unregistered = false, noDues = false, paid = false, amount = '', informal = false, developerHolds = false, plan = '', noDeed = false, newlyFormed = false, leave = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  // “$100 a year dues”接在“the … it has asked for”后面不通，去掉尾巴上的 dues。
  const amt = money(amount) || amountText(amount).replace(/(?:\s+in)?\s+(?:dues|fees?|assessments?)$/i, '');
  const what = noun(plan);
  const cited = clean(ruleAtHome(rule));
  const long = clean(since).replace(/^(?:for|since) (?=\d|about|over|more|almost|nearly)/i, '');
  const items = [
    noDues
      ? 'Any recorded document that requires owners to belong or to pay, with its recording number, date and county. The one I have found recorded sets building restrictions and says nothing about an association or dues.'
      : 'A copy of the recorded declaration or covenants, with the recording number and date and the county where they are recorded, and every recorded amendment.',
    'The document that places my lot or unit within the association, with its legal description.',
    unregistered
      ? 'How the association was set up: its articles or other founding document and its state filing number, or a plain statement that it was never registered. I looked in the state\'s business register and did not find it.'
      : "The association's articles of incorporation or other formation document, and proof that it is in good standing.",
    ...(newlyFormed && !unregistered && !informal ? ['The provision of the recorded declaration that names this association, or the recorded document that handed it the powers in the declaration, with its date.'] : []),
    ...(selfAppointed ? ["The names of the directors, the date of the owners' meeting that elected them, and the notice and vote count of that meeting. If there was no election, the date by which all owners will be able to hold one."] : []),
    'The provision that authorizes the association to charge assessments to my home, and how the current amount was set.',
    ...(unregistered && paid ? ['What the dues have paid for in the last three years, what is left, and who can sign on the account. A short list is enough.'] : []),
    ...(amt && !(unregistered && paid) ? [clean(forWhat) ? `How the ${amt} for ${clean(forWhat)} was decided: who approved it and when, who owns the property it was spent on, and the contract and paid invoices.` : `An itemized statement showing how the ${amt} was calculated.`] : []),
    // 自己都说没成立过协会的，最省事的答复就是承认交钱自愿；不替业主下“不用交”的结论。
    ...(informal || unregistered || noDues ? [`If there is no such document or provision, a plain statement that joining and paying${amt ? ` the ${amt}` : ''} are voluntary.`] : []),
    ...(developerHolds ? ["The recorded document, if there is one, by which the developer handed its rights under the declaration to the association. If there is none yet, please tell every owner in writing before accepting those rights, so that owners can be heard first."] : []),
    ...(cited ? [`The recorded provision that does not allow ${cited}, the provision that lets the association fine an owner or record a lien over it, and the date the association began to hold those powers.`] : []),
    ...(what ? [`The provision, if any, that requires the association's approval for ${what} on my lot, and the date the association began to hold that power.`] : []),
    // 车轮 2026-12-18：“进了 HOA 还能退出吗 / 把我的地块移出去”这类帖子导购以前答“没有功能”。只问条款和所需票数，不说能不能退。
    ...(leave ? ['The provision, if any, that allows a lot to be withdrawn from the association or the association to be terminated, and the vote or consent it requires.'] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    paid && unregistered ? `I am trying to understand how our association was set up, and whether my lot has to belong to it and pay${amt ? ` the ${amt}` : ' dues'}.` : `I am asking the association to show, in writing, the authority under which it requires my home to belong to it and pay${amt ? ` the ${amt} it has asked for` : ' assessments'}.`,
    ...(noDeed ? ['My deed and the documents I received at closing do not mention the association.'] : []),
    ...(newlyFormed ? ['The association was formed or began collecting after I bought my home.'] : []),
    ...(paid ? [PAID.notAgreement(amt ? `the ${amt}` : 'the dues', 'my lot must belong or pay')] : []),
    ...(informal ? ['As I understand it, no association was ever set up for this neighborhood.'] : []),
    ...(developerHolds ? ['As I understand it, the developer still holds the rights under the recorded declaration.'] : []),
    ...(cited ? [`I have also received a notice about ${cited}.${long ? ` It has been like that for ${long}.` : ''} I dispute that notice until the association shows that it has the power to send it.`] : []),
    '',
    `Please send me, by ${addDays(today, AUTH_DAYS)}:`,
    ...items.map((x, n) => `${n + 1}. ${x}`),
    '',
    paid && unregistered ? 'I am not accusing anyone, and I would like us to stay good neighbors. If the answer to some of these is that there is no such paper, please just say so.' : `Until I have these, please do not ${cited ? 'fine me, ' : ''}record a lien or send my account to collection, and please treat any amount demanded as disputed.${newlyFormed && selfAppointed ? ' I am asking the other owners the same questions, and I will share your answer with them.' : ''}`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
