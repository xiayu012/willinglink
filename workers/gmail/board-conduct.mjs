// “某位董事对我态度恶劣/针对我/独断专行”（2026-12-18，车轮先碾后做：说明碾 600 帖，露娜判办成 52 个，其中 44 个没有别的功能管，另有 194 个办成一半）。
// 业主（或另一位董事）写给全体董事会，不是写给那个人：按日期写下发生了什么；请董事会确认那人是否有董事会授权；
// 以后只通过一个书面联系人打交道；把这件事排上下次公开会议。中性，只写事实，不骂人、不指控犯罪。
// 邻居之间的威胁骚扰不归这里（那是警察的事）；信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { inquiryRule, mustCertify } from './owner-inquiry.mjs';

export const CONDUCT_DAYS = 14;
export const CONDUCT_KINDS = {
  threat: 'Threatening, fining or charging me because I spoke up or complained',
  rude: 'Rude, hostile or intimidating toward me',
  singled: 'Singling me out or retaliating against me',
  alone: 'Acting alone, without the board deciding',
  private: 'Sharing or misusing my private information',
  hands: 'Put hands on me or threatened me in person',
  orders: 'We manage the association and one director is instructing our staff without a board decision',
};
const WHAT = {
  threat: 'has threatened or penalized me after I spoke up or complained',
  rude: 'has been hostile or intimidating toward me',
  singled: 'has singled me out or retaliated against me',
  // 2026-12-23：信里正问董事会有没有授权，就不能先断定没有。
  alone: 'has acted on the association\'s behalf, as far as I know without a decision of the board',
  private: 'has shared or misused my private information',
  hands: 'put hands on me or threatened me in person',
};
// 2026-12-20：约 5 帖业主因发帖、差评、发言被威胁告诽谤或被发停止函（y1j5qm、18h0ye7、1bmqjj8、v4vami、1b7alyg）。
// 禁止协会报复发声业主的法条，全美查过（law-sweeps.mjs）。条件原样写出，不替业主断言条件已满足；佛州独栋协会（720 章）没有这一条。
export const RETALIATION_LAWS = {
  California: 'Under California Civil Code §4515(e), an association may not retaliate against a member or resident for using the rights in that section, including meeting, petitioning and sharing information about association matters.',
  Nevada: 'Under NRS 116.31183, the board, a director or a manager may not retaliate against an owner for complaining in good faith about a violation, asking in good faith to review association records, or recommending a change of attorney, manager or vendor; the owner may sue for damages and attorney fees.',
  Florida: 'If this is a condominium: under Fla. Stat. §718.1224(3), it is unlawful for the association to fine an owner, or to bring or threaten a civil action such as defamation, because the owner in good faith complained or took part in association matters as that section describes.',
  Hawaii: 'If this is a condominium: under HRS §514B-191, the association, its board and managing agent may not retaliate against an owner who lawfully complains about or reports a violation, or who exercises a right under the law or the governing documents, and the owner may sue.',
  Maryland: 'If this is a condominium: under Md. Code, Real Prop. §11-109(c)(21), the governing body may not retaliate against unit owners for exercising rights guaranteed by law or by the governing documents.',
  Minnesota: 'From January 1, 2027, under Minn. Stat. §515B.4-116(e), an association may not retaliate against a unit owner for asserting a right, including by imposing a fine or charge the governing documents do not authorize.',
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');

export function boardConductLetter({ kind = '', who = '', what = '', when = '', police = '', director = false, notCondo = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, CONDUCT_DAYS);
  // 实测 2026-12-20：物业公司说“主席不经董事会表决就指挥我们的员工”，原来没有信可写。物业也是服务对象。
  // 不引法条：指示权限来自管理合同和董事会决议。
  if (kind === 'orders') {
    return [
      hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
      '',
      `We manage the association, and ${t(who) || 'one director'} has been giving instructions to our staff without a decision of the board that we know of.`,
      ...(sentence(what) ? [`What happened: ${sentence(what)}`] : []),
      ...(t(when) ? [`When: ${t(when)}.`] : []),
      'We want to carry out the board\'s decisions and need to know who speaks for it.',
      '',
      'Please:',
      `1. By ${due}, confirm in writing who may give us instructions, and on which matters and spending limits.`,
      `2. State whether the board authorized the instructions described above, and if so send the resolution or minutes.`,
      '3. Name one director as our contact for day-to-day matters.',
      '4. Put this on the agenda of the next board meeting and record the answer in the minutes.',
      '',
      'Until we have the answer, we will ask that instructions be put in writing and will bring to the board any that spend money, sign for the association or affect an owner\'s account.',
      '',
      'Please reply to this email.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  // “主席，还有物业在某事里的份”整句塞进“是否得到授权”里读不通：说人的地方只留人（2026-12-23，18df650）。
  const short = t(who).split(/,\s+(?:with|and|along|plus|who|for)\b/i)[0].replace(/^The\b/, 'the');
  const person = short || 'a member of the board';
  // 实跑（2026-12-20）：威胁常常来自“董事会”或物业公司本身，不是某一位董事：信不能写成“董事会里的某人有没有董事会授权”。
  const threat = kind === 'threat';
  // 动了手：先要不再当面接触、那个人回避，不先问“是不是董事会授权的”（2026-12-23，1q6wn3x）。
  const hands = kind === 'hands';
  // 佛州公寓、华盛顿：同一封信寄挂号就是法定的书面询问，董事会 30 天内必须答，不必另写一封。
  const legal = mustCertify({ state, notCondo });
  const by = legal ? 'within 30 days after you receive this letter' : `by ${due}`;
  const whole = threat && (!t(who) || /\b(the board|board of directors|management|manager|hoa|association|company|attorney|lawyer)\b/i.test(who) && !/president|treasurer|secretary|director /i.test(who));
  const law = !notCondo && (kind === 'threat' || kind === 'singled') ? RETALIATION_LAWS[/** @type {keyof typeof RETALIATION_LAWS} */ (state)] : '';
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    threat
      ? `I am writing to the whole board${director ? ', as a fellow director,' : ''} about a threat or penalty against me after I spoke up or complained${short ? `, from ${short}` : ''}.`
      : `I am writing to the whole board${director ? ', as a fellow director,' : ''} about the conduct of ${person}, who ${WHAT[/** @type {keyof typeof WHAT} */ (kind)] ?? 'has treated me in a way I ask the board to look at'}.`,
    ...(sentence(what) ? [`What happened: ${sentence(what)}`] : []),
    ...(t(when) ? [`When: ${t(when)}.`] : []),
    ...(sentence(police) ? [`Police: ${sentence(police)}`] : []),
    'I am stating what happened as I experienced it. I am not asking the board to take my word without hearing the other side.',
    '',
    'Please:',
    hands
      ? `1. Confirm in writing, ${by}, that ${person} will not approach or contact me in person about association matters, and that the board has heard ${person}'s account as well as mine.`
      : whole
      ? `1. Tell me in writing, ${by}, whether the board decided on this, at which meeting, and whether you stand by it or withdraw it.`
      : `1. Tell me in writing, ${by}, whether ${person} was acting with the authority of the board.`,
    hands
      ? `2. Name someone other than ${person} I should deal with on association matters from now on, in writing only.`
      : '2. Name one person I should deal with on association matters from now on, in writing only.',
    hands
      ? `3. Put this on the agenda of the next board meeting, ask ${person} not to vote on it, and tell me what the board decides.`
      : '3. Put this on the agenda of the next board meeting and tell me what the board decides.',
    "4. Send me the association's code of conduct or ethics policy for directors, if it has one.",
    // 2026-12-18 整堆读主席独断 37 帖：董事责任险的保险公司是个会认真对待的第三方；董事会为保住保单一般要向它报告。
    "5. If the association carries directors' and officers' liability insurance, report this matter to that insurer and tell me that you have.",
    ...(kind === 'threat' ? [
      '6. If anyone says something I wrote or said is false, quote the exact words and say what is wrong with them. I will correct any statement of fact that is shown to be wrong.',
      '7. Until the board has answered, please do not fine, charge or take action against me for raising these matters, and keep all related messages and records.',
    ] : []),
    ...(hands ? ['6. Keep any camera recordings, messages and notes about what happened.'] : []),
    ...(law ? ['', law] : []),
    ...(legal ? ['', 'I am sending this by certified mail, return receipt requested, as a written inquiry to the board.', '', inquiryRule({ state, notCondo })?.law ?? ''] : []),
    '',
    // 董事对外散发董事会内部的事，容易反被说泄密；他能做的是在会上提（2026-12-23，18df650）。
    director
      ? `If I have no answer ${by}, I will raise this at the next open board meeting and ask that my request and the board's answer go into the minutes.`
      : `If I have no answer ${by}, I will share this letter with the other owners and collect signatures for a special meeting about it.`,
    '',
    'Please keep this letter in the association\'s records. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
