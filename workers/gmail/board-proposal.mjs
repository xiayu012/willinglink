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
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const PROPOSAL_DAYS = 14;
export const PROPOSAL_KINDS = {
  adopt: 'Adopt a new rule or policy',
  change: 'Change an existing rule or policy',
  draft: 'Change a draft rule before the board votes on it',
  drop: 'Drop a rule or a plan',
  decide: 'Decide on something the community needs',
  volunteer: 'Let neighbors clean up or improve a shared area themselves',
};
const ASK = {
  adopt: 'I am asking the board to consider adopting a rule or policy.',
  change: 'I am asking the board to consider changing an existing rule or policy.',
  draft: 'I am writing about the draft rule or policy the board has proposed. Please consider these changes before voting on it.',
  drop: 'I am asking the board to consider dropping a rule or plan.',
  decide: 'I am asking the board to consider and decide on a matter for the community.',
  volunteer: 'Some of us would like to clean up or improve a shared area ourselves, with the board\'s approval.',
};
// 填进来的话有时尾巴带分号、句号打了两个（2026-12-23 线上实测：“committee;.”“palettes.. Owners”），收干净再放进信里。
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' ').replace(/(?<!\.)\.\.(?!\.)/g, '.').replace(/[;,:\s]+$/, ''); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function boardProposalLetter({ kind = '', proposal = '', why = '', support = '', offer = '', speak = false, director = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, PROPOSAL_DAYS));
  const draft = kind === 'draft';
  const [p, y, s, o] = [sentence(proposal), sentence(why), sentence(support), sentence(offer)];
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `${director ? 'As a member of the board, ' : ''}${(ASK[/** @type {keyof typeof ASK} */ (kind)] ?? 'I am asking the board to consider a proposal.')}`,
    ...(p ? ['', `${draft ? 'What I ask to change' : 'The proposal'}: ${p}`] : []),
    ...(y ? [`Why: ${y}`] : []),
    ...(s ? [`Who supports it: ${s}`] : []),
    ...(o ? [`What we offer to put in: ${o}`] : []),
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
    ...(draft ? [
      `1. Tell me the date of the open meeting where the board will take up the draft${speak ? ', and let me speak before the vote' : ''}.`,
      '2. Tell me which provision of the governing documents lets the board adopt this rule itself. If there is none, please put it to a vote of the owners.',
      '3. Send owners the revised text before the vote, so they can read what is being decided.',
      '4. Tell me in writing which of these changes the board accepts, and the reason for any it does not.',
      '',
      `Please reply to this email by ${due}, and before any vote on the draft.`,
    ] : [
      '1. Put this proposal on the agenda of the next open board meeting, and tell me the date.',
      `2. ${speak ? 'Let me speak for it at that meeting, and take' : 'Take'} a vote on it, recorded in the minutes.`,
      '3. Tell me the result in writing. If the board decides against it, please give the reason, and say what change would make it acceptable.',
      '',
      `Please confirm by ${due} that it is on the agenda. Please reply to this email.`,
    ]),
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 请邻居一起签的要求（2026-12-23，r/HOA 1vnmxt9：想联名请董事会不续约物业，又怕签名的人惹上官司）。
 * 只放请求，不放对谁的指责，签名页也没有留言栏，签的人只对这几句负责；理由留在他自己那封信里。
 * 提案写成“我要……”的不能替别人说，不给联署。
 * @param {{ kind?: string, proposal?: string, director?: boolean }} a @returns {string[]} */
export function proposalJointItems({ kind = '', proposal = '', director = false }) {
  const p = String(proposal ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  if (!p || director || /\b(I|I'm|I'd|me|my|mine)\b/.test(p)) return [];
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
