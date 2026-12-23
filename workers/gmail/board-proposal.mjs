// “把你的提议排上董事会的议程”（2026-12-18，车轮：没被任何功能办成的帖子里约 8%——
// 想让董事会采纳、修改或取消一条规则/政策，或对一件事做出决定：垃圾桶摆放时限、访客停车证怎么分、休眠季草坪宽限、给大门加安保……
// 现有功能只管“董事会已经改了规则”（rules-vote / reverse-rule）和“改章程要全体业主投票”（amendment），没有“向董事会提一个议案”）。
// 业主或一位董事写给董事会：议案的原话、理由、有多少人支持；请排进下次公开会议的议程、表决、书面告知结果。
// 不引任何法条，不说董事会“必须”采纳；信不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-19（1tuso7k、1tvre8l、1u3zyc1：入口绿地荒了，协会说没预算，几户邻居愿意自己出钱出力）：
// 董事会怕的是责任、保险和以后没人管，所以信里先把这些摆出来由它定条件，让它容易说“可以”。挖地前要先标地下管线（全美 811）。
// 读帖 2026-12-23（1y6k7mi：董事会发出节日装饰规定的草稿，还没表决；声明书里没有这一条，改声明书要 75%）：
// 原来只能写成“请董事会通过一条规则”，等于替董事会提它自己的草稿，还请它表决。草稿这一种改成：表决前先改这几处、说明凭哪条能定、改好的文字先发给业主。
// 不说董事会无权：权力范围要看声明书和各州法，没有逐州读过。
/* 读帖 2026-12-23（r/HOA bx3856：草稿要业主在年会上表决，室内刷漆换地板都要全体业主同意；多数业主住在外州）：
 * 原来的信当成董事会自己表决，问“凭哪条能定，没有就交业主投票”，这里本来就是业主投票；能决定结果的其他业主一封信也没有。
 * 写了投票时间（vote）就换成：把这一条拆出来单独投、把全文和不到场怎么投告诉每位业主；第二封写给其他业主，请他们读全文、投票。
 * 只引他抄来的原句和他自己的理由，不点名是谁提的，不说草稿违法。限制到自己家里面（inside）时加该州公寓法那一句。 */
/* 读帖 2026-12-23（r/HOA 1qnk9l1：新董事想在换屋顶、修外墙、摊派之前先告诉全体业主，不知道怎么跟其他董事开口）：
 * 原来董事发给同事的信和业主写的一样，要“书面告诉我结果和理由”；请大家点头的那份告知信也没有，点头以后还得自己从头写。
 * 加一种 inform：给董事的信请大家同意两件事（先发告知信、开一次说明会），第二封就是给全体业主的告知信，同意后直接发。
 * 告知信只写已知的和还没定的，不说是谁失职，不写没定的价钱；写明这次会不表决，免得业主以为自己能否决或已经同意。 */
/* 读帖 2026-12-23（r/HOA 1wit8d3，亚利桑那：建筑委员会的成员不同意邻屋那一侧再开一道门，规定里没有写，两人意见不一，物业转给董事会一天就批了）：
 * 规定没写的，不能靠他一个人觉得不合适来拒；他真正能做的是请董事会把标准写下来，写好以前照现有的字审。
 * 另外要两件事：两个委员意见不同时怎么办、转给董事会时把两边的书面意见一起附上。加 committee。 */
/* 读帖 2026-12-23（r/HOA 1fy94pu，田纳西：章程年底续期，董事会要把最高 500 美元的罚款写进章程，业主表决，日期没定）：
 * 只有写了投票时间才当成业主表决，日期没定就又写成“董事会自己的规则草稿”。加 ownersVote：业主表决、日期不知道，也走业主表决那一条，并先问日期。 */
/* 读帖 2026-12-23（r/HOA 1xgbvrs，密西西比 51 户新小区刚从开发商手里接过来：会长自己看、自己交了一长串违规，另外两位董事连照片都不看就不同意）：
 * 逐户的违规通知我们有，前面这一步没有：董事会还没有一把共同的尺子，业主也没听董事会说过。会长一个人不能替董事会执行。
 * 加一种 standard：给董事的信请大家同意五件事（看什么、谁去看、先提醒再通知、罚款要表决、已有的单子先压住），第二封给每一户，同意后直接发。
 * 不争“单子对不对”，先争得来同一把尺子；董事自己的家一样看。不引法条：听证那一步由逐户通知那边按州处理。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { insideLines } from './inside-unit.mjs';
import { ballotOutAsks, conductInstead, vagueQuestions } from './vague-ballot.mjs';
import { solarLetter, solarNotice } from './solar-guidelines.mjs';

export const PROPOSAL_DAYS = 14;
export const PROPOSAL_KINDS = {
  adopt: 'Adopt a new rule or policy',
  change: 'Change an existing rule or policy',
  draft: 'Change a draft rule or bylaw before the vote',
  drop: 'Drop a rule or a plan',
  decide: 'Decide on something the community needs',
  inform: 'Tell all owners about big work before they get the bill',
  volunteer: 'Let neighbors clean up or improve a shared area themselves',
  standard: 'Agree how the board checks and enforces the rules, the same for every home',
  solar: 'Set clear rules for solar panels before deciding the first request',
};
const ASK = {
  adopt: 'I am asking the board to consider adopting a rule or policy.',
  change: 'I am asking the board to consider changing an existing rule or policy.',
  draft: 'I am writing about the draft rule or policy the board has proposed. Please consider these changes before voting on it.',
  drop: 'I am asking the board to consider dropping a rule or plan.',
  decide: 'I am asking the board to consider and decide on a matter for the community.',
  inform: 'I would like us to tell all owners about the work that is coming, before anyone gets a bill.',
  volunteer: 'Some of us would like to clean up or improve a shared area ourselves, with the board\'s approval.',
  standard: 'I would like us to agree on one way to check and enforce the rules before any more notices go out.',
};
// 填进来的话有时尾巴带分号、句号打了两个（2026-12-23 线上实测：“committee;.”“palettes.. Owners”），收干净再放进信里。
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' ').replace(/(?<!\.)\.\.(?!\.)/g, '.').replace(/[;,:\s]+$/, ''); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function boardProposalLetter({ kind = '', proposal = '', why = '', support = '', offer = '', speak = false, director = false, committee = false, state = '', inside = false, clause = '', vote = '', ownersVote = false, vague = false, ballotOut = false, slanted = false, wrongDate = '', work = '', meeting = '', assessment = false, rules = '', start = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, PROPOSAL_DAYS));
  const draft = kind === 'draft';
  if (kind === 'inform') return informLetter({ work, why, meeting, assessment, hoaName, name, due });
  if (kind === 'standard') return standardLetter({ rules, why, hoaName, name, due });
  if (kind === 'solar') return solarLetter({ state, why, hoaName, name, due });
  const byOwners = draft && (Boolean(phrase(vote)) || ownersVote);
  const [v, c, d] = [draft ? phrase(vote) : '', draft ? quoted(clause) : '', draft ? sentence(wrongDate) : ''];
  const [p, y, s, o] = [sentence(proposal), sentence(why), sentence(support), sentence(offer)];
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    byOwners ? `I am writing about the change to our documents that owners will vote on${v ? ` (${v})` : ''}. ${ballotOut ? 'The ballot has already gone out. I am asking for clear wording before anyone is bound by it.' : 'Please change it before the vote.'}` : `${director ? 'As a member of the board, ' : committee ? 'As a member of the architectural committee, ' : ''}${(ASK[/** @type {keyof typeof ASK} */ (kind)] ?? 'I am asking the board to consider a proposal.')}`,
    ...(c ? ['', `The part I mean: "${c}"`] : []),
    ...(p ? ['', `${draft ? 'What I ask to change' : 'The proposal'}: ${p}`] : []),
    ...(y ? [`Why: ${y}`] : []),
    ...(s ? [`Who supports it: ${s}`] : []),
    ...(o ? [`What we offer to put in: ${o}`] : []),
    ...(committee && !draft ? ['', 'Until the board decides, I will review requests by the rules as they are written today. I am not asking to change any approval already given.'] : []),
    ...(draft && inside ? ['', ...insideLines(state), 'If the concern is noise, please write a rule about noise: a sound rating for new hard floors, the same for every home, and a written answer from the board by a set date.'] : []),
    // 2026-12-23（uqzx3f）：他说不出该改成什么，因为原文没写清；要问的几条由代码替他列出来。
    ...(byOwners && vague ? ['', 'The wording does not say enough to vote on. Before owners decide, please put these answers into the text itself:', ...vagueQuestions(c).map((q) => `- ${q}`), ...(conductInstead(c) ? ['', conductInstead(c)] : [])] : []),
    ...(d ? ['', `About the meeting: ${d}`] : []),
    ...(kind === 'volunteer' ? [
      '',
      'We will not start without written approval. The area stays the association\'s, and the board can set the conditions, for example:',
      '- It approves the plan and the plants before any work, and can stop it.',
      '- It tells us what its insurance needs from volunteers, or that only an insured contractor may do the work.',
      '- Underground lines are marked before anyone digs (call 811, free).',
      '- We agree in writing who looks after the area afterwards.',
    ] : []),
    '',
    'Please:',
    ...(byOwners && ballotOut ? [
      ...ballotOutAsks({ slanted }),
      'Tell every owner how many yes votes this needs, whether that is counted against all homes or only those that vote, and which section of our documents says so.',
      'Tell every owner who counts the ballots, by when, and that the count will be sent to all of us.',
      ...(d ? ['Set a date that our documents allow and that owners who work can attend, and send every owner a new notice.'] : []),
    ].map((x, i) => `${i + 1}. ${x}`).concat('', `Please reply to this email by ${due}, and before the last day to vote.`) : byOwners ? [
      '1. Put this part to its own vote, so that owners can accept the rest without it.',
      '2. Send every owner the full text, with the wording it replaces, before the vote.',
      '3. Tell every owner how to vote without attending (proxy, mail or online) and by when, and send the form with the text.',
      `4. Tell me how many votes this change needs, and which section of our documents says so${speak ? ', and let me speak before the vote' : ''}.`,
      ...(d ? ['5. Set a date that our documents allow and that owners who work can attend, and send every owner a new notice.'] : v ? [] : ['5. Tell every owner the date of the vote, and what happens to our documents if the change does not pass.']),
      '',
      `Please reply to this email by ${due}, and before the vote.`,
    ] : draft ? [
      `1. Tell me the date of the open meeting where the board will take up the draft${speak ? ', and let me speak before the vote' : ''}.`,
      '2. Tell me which provision of the governing documents lets the board adopt this rule itself. If there is none, please put it to a vote of the owners.',
      '3. Send owners the revised text before the vote, so they can read what is being decided.',
      '4. Tell me in writing which of these changes the board accepts, and the reason for any it does not.',
      '',
      `Please reply to this email by ${due}, and before any vote on the draft.`,
    ] : [
      '1. Put this proposal on the agenda of the next open board meeting, and tell me the date.',
      `2. ${speak ? 'Let me speak for it at that meeting, and take' : 'Take'} a vote on it, recorded in the minutes.`,
      director ? '3. If you would change something in it, tell me before the meeting, so that we vote on one text.' : '3. Tell me the result in writing. If the board decides against it, please give the reason, and say what change would make it acceptable.',
      ...(committee ? ['4. Say in the same decision what happens when the committee members disagree: who decides, by when, and that the board gets both written reasons before it votes.', '5. If the rule is adopted, send it to every owner, so that people know it before they plan their work.'] : []),
      '',
      `Please confirm by ${due} that it is on the agenda. Please reply to this email.`,
    ]),
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 请邻居一起签的要求（2026-12-23，r/HOA 1vnmxt9：想联名请董事会不续约物业，又怕签名的人惹上官司）。
 * 只放请求，不放对谁的指责，签名页也没有留言栏，签的人只对这几句负责；理由留在他自己那封信里。
 * 提案写成“我要……”的不能替别人说，不给联署。
 * @param {{ kind?: string, proposal?: string, director?: boolean, vote?: string, ownersVote?: boolean, vague?: boolean }} a @returns {string[]} */
export function proposalJointItems({ kind = '', proposal = '', director = false, vote = '', ownersVote = false, vague = false }) {
  if (kind === 'draft' && vague && !director && (phrase(vote) || ownersVote)) return [
    'Say in the text which homes and people the change covers, what the board could do under it, and what happens to homes it already applies to',
    'Send every owner one neutral ballot with the finished text, and the reasons for and against on a separate page',
    'Tell every owner how many votes it needs, how to vote without attending, and the count afterwards',
  ];
  const p = String(proposal ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  if (!p || director || kind === 'inform' || kind === 'standard' || kind === 'solar' || /\b(I|I'm|I'd|me|my|mine)\b/.test(p)) return [];
  if (kind === 'draft' && (phrase(vote) || ownersVote)) return [
    `Before owners vote, change the draft: ${p}`,
    'Put the disputed part to its own vote, so that owners can accept the rest without it',
    'Send every owner the full text and the form for voting without attending, before the vote',
  ];
  if (kind === 'draft') return [
    `Change the draft rule before any vote: ${p}`,
    'Send every owner the revised text and the date of the open meeting where it will be voted on, and let owners speak before the vote',
  ];
  return [
    `Vote on this proposal at the next open board meeting, and record the vote in the minutes: ${p}`,
    'Tell every owner the date of that meeting in advance, and let owners speak before the vote',
    'Send every owner the result in writing, with the reason if the answer is no',
  ];
}

/** 抄来的原句：去掉外面的引号。 @param {unknown} s */
const quoted = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/^["“”']+|["“”']+$/g, '').replace(/["“”]/g, "'");

/** 业主要表决的草稿：写给其他业主的一封。 */
export function votersNotice({ kind = '', vote = '', ownersVote = false, vague = false, ballotOut = false, inside = false, clause = '', proposal = '', why = '', wrongDate = '', hoaName = '', name = '', home = '' }) {
  const v = phrase(vote);
  if (kind !== 'draft' || !(v || ownersVote)) return null;
  const [c, p, y, d] = [quoted(clause), sentence(proposal), sentence(why), sentence(wrongDate)];
  return {
    title: 'For the other owners: they decide the vote',
    recipient: 'Other owners\' emails',
    subject: 'Please read this before you vote on the change to our documents',
    watch: false,
    body: [
      hoaName ? `To the owners of ${hoaName}` : 'To my fellow owners', '',
      `We are being asked to vote on a change to our documents${v ? ` (${v})` : ''}.${inside ? ' It limits what each of us may do inside our own home, whether we live in it or rent it out.' : ''}`,
      ...(c ? ['', 'This is the part to read closely:', `"${c}"`] : []),
      ...(y ? ['', `What worries me: ${y}`] : []),
      ...(p ? ['', `What I asked the board to change: ${p}`] : []),
      ...(d ? ['', `About the meeting: ${d}`] : []),
      ...(vague ? ['', 'What it does not tell us:', ...vagueQuestions(c).map((q) => `- ${q}`)] : []),
      ...(vague && conductInstead(c) ? ['', conductInstead(c)] : []),
      '',
      'Please:',
      ...(ballotOut ? ['- If you have not sent your ballot in, wait for the board\'s answer if the last day to vote allows it. If you have, ask whether you can change it.'] : []),
      '- Ask the board or the manager for the full text, and read it before you vote.',
      '- Vote, even if you live elsewhere or cannot come. Ask them now how to vote by proxy, by mail or online, and by when.',
      '- If you want this part changed or voted on separately, tell the board before the meeting.',
      '- Reply to me with what you think, also if you disagree.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n'),
  };
}

const phrase = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[.!?;,\s]+$/, '');

/** 董事写给其他董事：请大家同意先告诉业主。 */
function informLetter({ work, why, meeting, assessment, hoaName, name, due }) {
  const [w, y, m] = [phrase(work), sentence(why), phrase(meeting)];
  return [
    hoaName ? `To the directors, ${hoaName}` : 'To the directors', '',
    ASK.inform,
    ...(w ? ['', `The work: ${w}.`] : []),
    ...(y ? [`Why now: ${y}`] : []),
    '',
    'Owners who hear it early have time to plan and to ask. Owners who first hear it from a bill will fight the bill.', '',
    'I ask the board to approve two things:', '',
    '1. The message to all owners that I am sending you with this. It says what we know and what is not decided yet. Please send me your changes.',
    `2. An information meeting for all owners${m ? `: ${m}` : ', before the board decides on a contract or a price'}. Nothing is voted on there.`, '',
    `Please answer by ${due}. If you would rather talk first, let us put it on the agenda of the next board meeting.`,
    ...(assessment ? ['', 'If the money has to come from a special assessment, our documents and the state\'s law decide who votes and how much notice owners get. We should check that before we name a date for payment.'] : []),
    ...(name ? ['', name] : []),
  ].join('\n');
}

const FIX_DAYS = 14;
/** 董事写给其他董事：先定一把尺子。 */
function standardLetter({ rules, why, hoaName, name, due }) {
  const [r, y] = [phrase(rules), sentence(why)];
  return [
    hoaName ? `To the directors, ${hoaName}` : 'To the directors', '',
    ASK.standard,
    ...(y ? ['', y] : []), '',
    'If one director decides which homes get a notice, it looks personal, even when the notice is right. If we agree on the same steps for every home, nobody has to defend a list.', '',
    'I ask the board to approve these five points in one recorded vote:', '',
    `1. What we check: ${r ? `${r}. ` : 'a short list of rules that are already written in our documents. '}For each one we agree on what is plainly over the line, with a photo as the example, and leave the small things alone.`,
    '2. Who checks: the management company, on a set day once a month, from the street, every home including ours. If we have no manager, two directors go together.',
    `3. First a friendly reminder with a photo, and ${FIX_DAYS} days to fix it or ask for more time. No fine and no fee.`,
    '4. Only if it is still there after that: a written notice that names the rule, and a chance to be heard. Any fine takes a vote of the board and has to be allowed by our documents.',
    '5. Reports of this kind already sent in wait. Every home starts fresh once it has the message below, and the first check comes after that.', '',
    'With this I am sending you a message for every home. Please send me your changes to both.', '',
    `Please answer by ${due}, and tell me which point you would change. If you would rather talk first, let us put it on the agenda of the next board meeting. I will go by what the majority decides.`,
    ...(name ? ['', name] : []),
  ].join('\n');
}
function standardNotice({ rules, start, hoaName, name }) {
  const [r, d] = [phrase(rules), phrase(start).replace(/^(?:on|from|starting|as of) /i, '')];
  return {
    title: 'For every home: send it once the board agrees',
    recipient: 'All owners\' emails (mail it to homes without one)',
    subject: 'How we will check the community rules, the same for every home',
    watch: false,
    body: [
      hoaName ? `To every home in ${hoaName}` : 'To every home', '',
      'The board has agreed on one way to look after the community rules. It is the same for every home, including the directors\' homes.', '',
      `What we will look at: ${r ? `${r}.` : 'the few rules everyone can see from the street.'} Small things are not the point.`,
      `When: once a month, from the street.${d ? ` The first check is on ${d}.` : ' We will tell you the date of the first check before it happens.'} For these items every home starts fresh.`, '',
      'What happens if something needs attention:',
      `1. You get a friendly reminder with a photo. You have ${FIX_DAYS} days to fix it. There is no fine and no fee.`,
      '2. If you need more time, or the plant or lawn is still the builder\'s to replace, reply and tell us. We will agree on a date.',
      '3. Only if nothing happens do we send a written notice. You can tell the board your side before it decides anything.', '',
      'Please reply if:',
      '- You never received a copy of the rules. We will send you one.',
      '- You are ill, away or cannot do the work right now. A neighbor may be able to help.',
      '- You think one of these rules no longer fits our community. Rules can be changed, and we would like to know.', '',
      ...(name ? [name] : []), 'For the board',
    ].join('\n'),
  };
}

/** 给全体业主的告知信，董事会同意后发。 */
export function ownersNotice({ kind = '', rules = '', start = '', work = '', why = '', meeting = '', assessment = false, hoaName = '', name = '' }) {
  if (kind === 'standard') return standardNotice({ rules, start, hoaName, name });
  if (kind === 'solar') return solarNotice({ hoaName, name });
  if (kind !== 'inform') return null;
  const [w, y, m] = [phrase(work), sentence(why), phrase(meeting)];
  return {
    title: 'For all owners: send it once the board agrees',
    recipient: 'All owners\' emails',
    subject: 'Work planned on our community: what we know so far',
    /* 告知，不催回音。 */
    watch: false,
    body: [
      hoaName ? `To all owners, ${hoaName}` : 'To all owners', '',
      `The board is planning major work this year${w ? `: ${w}` : ''}. We want you to hear about it now, before anything is signed.`, '',
      ...(y ? [`Why it is needed: ${y}`, ''] : []),
      `What is not decided yet: the contractor, the price and the dates.${assessment ? ' Owners will probably have to pay a special assessment. No amount is set. Before anything is due, every home will be told its own share, how it was calculated and what the choices are for paying it.' : ' We will tell you how it will be paid for as soon as we know.'}`, '',
      m ? `We are holding an information meeting for all owners: ${m}. You can ask anything there. Nothing is voted on at this meeting.` : 'We will hold an information meeting for all owners and send you the date. You can ask anything there. Nothing is voted on at this meeting.', '',
      'Until then, please:',
      '- Reply with your questions, and we will answer them for everyone at the meeting.',
      // 只有修房子的活才请业主报漏水和损坏，改绿化这类事不问。
      ...(/\b(?:roof|wall|plumb|pipe|siding|balcon|deck|elevator|window|foundation|concrete|repair|masonry)/i.test(`${w} ${y}`) || !w ? ['- Tell us about any leak or damage at your home that may be part of this, with a photo and the date you first saw it.'] : []),
      '- If you are selling your home, give this message to your agent and the buyer.',
      '- If you bought recently and this is news to you, write to us. We will go through it with you.', '',
      ...(name ? [name] : []), 'For the board',
    ].join('\n'),
  };
}
