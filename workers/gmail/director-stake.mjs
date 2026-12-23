// 一位董事自己就是争议的另一方（2026-12-23，r/HOA 12lyft4，德州业主协会：董事买下一块地，董事会认为那是协会的；县里在查；
// 请她辞职她不肯，表决也过不了，因为五位董事里她和两位朋友是多数。她还管着钱，不断推动打官司和大额开支，绕过董事会给人加费、上留置、说要拍卖）。
// 发帖人问“有没有法律能让她先停职”“主席有没有特别的权力”。多半没有：主席没有停别人职的权力，董事的席位归业主管。
// 所以不走“赶她下来”。眼前要办成的是三件，都不必赶走谁：她不替协会决定自己的这件事；钱和法律手续要有人一起看；地归谁由中立的人查清。
// 站在她一边看：地她可能就是合法买的，产权没查清以前谁也不能说她占了协会的地。所以同一份决议也管协会：在查清以前不对她上留置、不断她的权利，她仍有业主的一切权利，有机会说明。
// 另两位董事是她的朋友，不会投“让她走”，却不容易反对“自己的官司自己不投票”。每个人的票点名记下来，业主看得到；这是真实的压力。
// 法条只说一件：协会和一位董事订的协议（和解、买卖、换地）由没有利害关系的董事批。这不等于法律要求她对一切事回避，信里照实分开写。
// 56 个辖区和原句在 law-sweeps/director-stake.mjs（2026-12-23 读）。德州另引已有的公开会议一条（change-request.mjs 同源）。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const STAKE_DAYS = 10;
export const STAKE_WRITERS = { director: 'I am on the board', owner: 'I own a home here' };

const most = (/** @type {string} */ cite) => `Under ${cite}, an agreement between a nonprofit corporation and one of its directors is protected from challenge on that ground when the facts are disclosed and a majority of the directors who have no interest in it approve it.`;
const two = (/** @type {string} */ cite) => `${most(cite)} One director alone cannot approve it.`;
const uncounted = (/** @type {string} */ cite) => `Under ${cite}, an agreement between a nonprofit corporation and one of its directors can be approved by the board after the facts are disclosed, by a vote that is enough without counting that director's vote.`;
const barred = (/** @type {string} */ cite) => `Under ${cite}, when the board of a nonprofit corporation approves an agreement with one of its directors, that director may not vote on it and is not counted for the quorum.`;

/** 本州非营利公司法怎么说“和董事订的协议”。没列的州不写法律。 @type {Record<string, string>} */
export const STAKE_LAW = {
  Arizona: `${most('A.R.S. §10-3862')} At least two such directors must approve it.`,
  Arkansas: `Under Ark. Code §4-33-831, an agreement between a nonprofit corporation and one of its directors can be approved by a majority of the directors who have no interest in it, but by no less than a majority of the whole board.`,
  California: uncounted('Corp. Code §7233'),
  Colorado: most('C.R.S. §7-128-501'),
  'District of Columbia': most('D.C. Code §29-406.70'),
  Florida: uncounted('Fla. Stat. §617.0832'),
  Georgia: `${most('O.C.G.A. §14-3-862')} At least two such directors must approve it. A director whose family, money or job ties to the interested director could sway the vote does not count as one of them.`,
  Hawaii: two('HRS §414D-150'),
  Idaho: most('Idaho Code §30-30-619'),
  Illinois: most('805 ILCS 105/108.60'),
  Indiana: most('the Indiana nonprofit corporation law (IC 23-17)'),
  Iowa: two('Iowa Code §504.833'),
  Kansas: most('K.S.A. §17-6304'),
  Louisiana: uncounted('La. R.S. §12:228'),
  Maryland: most('Md. Code, Corps. & Ass’ns §2-419'),
  Michigan: most('MCL §450.2545a'),
  Minnesota: barred('Minn. Stat. §317A.255'),
  Mississippi: two('Miss. Code §79-11-269'),
  Missouri: two('RSMo §355.416'),
  Montana: most('Mont. Code §35-2-418'),
  Nebraska: two('Neb. Rev. Stat. §21-1987'),
  Nevada: most('the Nevada nonprofit corporation law (NRS chapter 82)'),
  'New Jersey': most('N.J.S.A. §15A:6-8'),
  'North Carolina': two('N.C.G.S. §55A-8-31'),
  'North Dakota': barred('N.D.C.C. §10-33-46'),
  Ohio: most('Ohio R.C. §1702.301'),
  Oklahoma: most('18 O.S. §1030'),
  Pennsylvania: most('15 Pa.C.S. §5728'),
  'South Carolina': two('S.C. Code §33-31-831'),
  Tennessee: `${most('Tenn. Code §48-58-703')} At least two such directors must approve it, and they decide without the interested director taking part.`,
  Texas: most('Tex. Bus. Orgs. Code §22.230'),
  Washington: most('RCW 24.03A.615'),
  'West Virginia': most('W. Va. Code §31E-8-860'),
  Wyoming: two('Wyo. Stat. §17-19-831'),
};
/** 罚款、执法、拍卖要在公开会上表决。只用读过原句的州。 */
export const STAKE_OPEN = {
  Texas: 'If this association is a property owners\' association governed by Texas Property Code chapter 209, §209.0051(h) says the board may not consider or vote on fines, foreclosure or other enforcement actions except in an open meeting for which owners were given prior notice (with an exception for temporary restraining orders and threats to health or safety).',
  California: 'Under California Civil Code §4910(a), the board may not take action on any item of business outside of a board meeting.',
};

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const up = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

/** @typedef {{ writer?: string, who?: string, matter?: string, sides?: string, money?: boolean, actions?: string, limit?: string, meeting?: string, state?: string, hoaName?: string, name?: string, home?: string, today?: string }} StakeFacts */
const whoOf = (/** @type {StakeFacts} */ a) => t(a.who).replace(/^(The|Our|A|One)\b/, (m) => m.toLowerCase()) || 'one of our directors';

/** 邻居一起签的几条。 */
export const stakeJoint = (/** @type {StakeFacts} */ a) => [
  'Have the directors with no personal interest decide this matter, and record each director\'s vote by name in the minutes.',
  'Get a title search and a survey, or another neutral finding that fits the dispute, and send every owner the result.',
  'Bring every lawsuit, lien, foreclosure and large payment to an open board meeting for a vote before it happens.',
  ...(a.money ? ['Have two directors with no part in this dispute approve each payment, and send every director the bank statement each month.'] : []),
];

export function stakeLetter(/** @type {StakeFacts} */ a) {
  const who = whoOf(a);
  const due = human(addDays(a.today || fineToday(), STAKE_DAYS));
  const law = STAKE_LAW[t(a.state)];
  const open = /** @type {Record<string, string>} */ (STAKE_OPEN)[t(a.state)];
  const at = t(a.meeting) ? `at the board meeting (${t(a.meeting)})` : 'at the next board meeting';
  return [
    `To every member of the Board of Directors${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    `I am writing ${a.writer === 'director' ? 'as a member of the board' : 'as an owner'} about a matter in which ${who} and the association are on opposite sides.`,
    ...(sentence(a.matter) ? [`The matter: ${sentence(a.matter)}`] : []),
    ...(sentence(a.sides) ? [`Where it stands: ${sentence(a.sides)}`] : []),
    '',
    'I am not asking the board to decide today who is right, and I am not asking anyone to resign. No one should have to decide for the association and for themselves in the same dispute. That is unfair to the association, and it leaves the director open to blame whatever the outcome.',
    ...(law ? ['', `${law.replace(/^Under/, 'If our association is a nonprofit corporation: under')} If this ends in a settlement, a sale or any other agreement, the vote should be taken that way.`] : []),
    ...(sentence(a.actions) ? ['', `Steps already taken in the association's name that I would like the board to look at: ${sentence(a.actions)}`, ...(open ? [open] : [])] : []),
    '',
    'Please:',
    ...[
      `Vote on the attached resolution ${at}, and record each director's vote by name.`,
      `Tell me by ${due} whether it is on the agenda.`,
      ...(t(a.actions) ? ['For each step listed above, say when the board voted on it and where the minutes show it. Put any step that had no vote on the agenda, to keep it or undo it.'] : []),
      'Until that vote, start no new lawsuit, lien or foreclosure, and pay nothing outside the budget, without a vote of the board. True emergencies are the exception.',
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    'If the board votes no, please write the reason in the minutes. Owners will ask who decided this matter for them, and a court may ask the same.',
    '',
    'Please reply to all.',
    ...([t(a.name), t(a.home)].filter(Boolean).length ? ['', ...[t(a.name), t(a.home)].filter(Boolean)] : []),
  ].join('\n');
}

/** 能直接表决的一份：两边都受约束。 */
export function stakeResolution(/** @type {StakeFacts} */ a) {
  const who = up(whoOf(a));
  const limit = t(a.limit).replace(/^\$\s*/, '');
  // 产权类的话（查地契、别卖别围）只给地的争议；被狗咬、吵架这类不能照写（读帖 13zgkjd）。
  const about = `${t(a.matter)} ${t(a.sides)} ${t(a.actions)}`;
  const land = /\b(land|lot|parcel|plat|deed|title|boundar(y|ies)|easements?|propert(y|ies)|common (area|ground)s?|strip|acre)/i.test(t(a.matter));
  const claim = /\b(sue[sd]?|suing|lawsuit|claim|injur\w*|bit|bites?|bitten|hurt|damages?)\b/i.test(about);
  const lines = [
    `This resolution covers one matter: ${t(a.matter) || '________________________________'}. It does not decide who is right.`,
    `${who} takes no part in the board's discussion, votes or legal advice on this matter, and remains a director for everything else.`,
    `${who} may give the board a written statement and documents, like any owner, and the board reads them before it decides.`,
    'The directors with no personal interest choose the association\'s attorney for this matter. The attorney works for the association and reports to those directors.',
    ...(land ? [
      'Those directors get a neutral finding before anything else: for land, a title search and a survey, and the county\'s answer if there is one. Both sides receive the full result.',
      `Until then ${whoOf(a)} is asked not to sell, build on, fence or borrow against anything in dispute, and the association will not lien, fine or cut off ${whoOf(a)} over this matter. Either side may still file what a legal deadline requires.`,
    ] : [
      'Those directors collect the facts from people and records with no stake in it, such as written statements, documents and any official report, before anything else. Both sides receive what is collected.',
      `Until then the association will not fine or cut off ${whoOf(a)} over this matter. Either side may still file what a legal deadline requires.`,
    ]),
    ...(claim ? ['Within 3 days, the secretary tells the association\'s insurer in writing about this matter and any threat to sue. Policies often require prompt notice.'] : []),
    'Any agreement with this director needs a majority of the directors who have no interest in it. The facts and the vote go in the minutes.',
    'No lawsuit, lien or foreclosure against any owner starts without a vote at a board meeting that owners were told about.',
    ...(a.money ? [
      `While this matter is open, two directors other than ${whoOf(a)} approve each payment${limit ? ` over $${limit}` : ''}, and the bank sends each director the statement every month.`,
      'The board chooses another director to act as treasurer until the matter is settled. This is a change of duties, not a finding against anyone.',
    ] : []),
    'The secretary tells all owners, within 14 days, that there is a dispute, who is deciding it for the association and what it has cost so far.',
  ];
  return [
    `Resolution: a matter between the association and one of its directors${t(a.hoaName) ? `\n${t(a.hoaName)}` : ''}`,
    '',
    'The board resolves:',
    '',
    ...lines.map((x, i) => `${i + 1}. ${x}`),
    '',
    'Where the law or the bylaws say something different, they control.',
    '',
    'Votes by name (yes, no, did not vote): ______________________________________',
    '',
    'Date: ______________      Secretary: _________________________________',
  ].join('\n');
}
