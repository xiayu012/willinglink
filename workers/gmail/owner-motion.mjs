// 不涉钱的业主表决：改章程、罢免、董事会选举、别的提案（2026-12-27，读帖考试 100 帖里 17 帖缺这件）。
// 走特别摊派那一套（通知、会议、每户一票、计票、过半数董事点头发结果），这里只管它和钱的不同处。
// 门槛只用读过原句的：改章程的比例在 amendment-vote-law.mjs；秘密投票只认加州 Civil Code § 5100(a)（选举、罢免、改章程）
// 和内华达罢免（NRS 116.31036，special-meeting-states.mjs）。别的没查到，照实说，按章程；章程的数本人没说就由董事看着票数宣布。
// 业主会议的通知天数没有逐州读过：加州秘密投票 30 天（§5115，选举信里读过），别处用 14 天并说明是我们的默认。
import { amendmentShare } from './amendment-vote-law.mjs';
import { amendmentLaw } from './amendment-recorded.mjs';
import { homesNeeded, pctText } from './special-assessment-rules.mjs';

export const MOTION_KINDS = ['amendment', 'removal', 'election', 'other'];
/** @typedef {{ kind: string, text: string, person?: string, candidates?: string[], seats?: number }} Motion */

export const motionTitle = (/** @type {Motion} */ m) => ({ amendment: 'Proposed change to the governing documents', removal: 'Vote on removing a director', election: 'Board election', other: 'Proposal for an owners’ vote' })[m.kind];
const clean = (s) => String(s ?? '').trim().replace(/[.\s]+$/, '');
/** 信里一句话怎么叫这件事。 */
export const motionTopic = (/** @type {Motion} */ m) => m.kind === 'election' ? 'the board election' : m.kind === 'removal' ? `removing ${clean(m.person)} from the board` : m.kind === 'amendment' ? 'the change to the governing documents' : 'the proposal';

export function motionPlan(a) {
  const m = a.motion, condo = a.kind === 'condo';
  const docsPct = a.docs === 'vote' ? a.docsPct || 0 : 0;
  const share = m.kind === 'amendment' ? amendmentShare({ state: a.state, condo, docs: docsPct, homes: a.homes }) : null;
  const elect = m.kind === 'election';
  const pct = elect ? 0 : share ? share.n : docsPct;
  const fromLaw = Boolean(share?.cite);
  const secretLaw = (a.state === 'California' && m.kind !== 'other') ? 'Civil Code § 5100(a)' : a.state === 'Nevada' && m.kind === 'removal' ? 'NRS 116.31036' : '';
  const base = fromLaw ? 'all' : a.docsBase === 'voting' ? 'voting' : 'all';
  const noticeMin = Math.min(60, Math.max(a.docsNotice || 0, a.state === 'California' && secretLaw ? 30 : 14));
  const unclear = [];
  if (!(a.state === 'California' && secretLaw)) unclear.push(`We have not read a law setting the notice period for this meeting in ${a.state}. We use at least ${noticeMin} days: check your documents.`);
  if (elect) unclear.push('We have not read a law in your state on how a winner is decided. We list the counts and take the most votes: check your documents for a quorum or cumulative voting.');
  else if (!pct) unclear.push('We found no state percentage for this and you have not given your documents’ one. We count the votes, and the board says whether it carried.');
  else if (!fromLaw) unclear.push(`We found no state percentage for this, so the figure is the one you gave from your documents.`);
  if (!a.quorumPct) unclear.push('Whether your documents set a quorum (how many homes must take part).');
  if (m.kind === 'removal') unclear.push('Some states have a special removal procedure that a plain meeting vote does not satisfy. Check your state’s rule before you send.');
  return {
    motion: m, elect, secretLaw, secret: elect || Boolean(secretLaw), mode: elect ? 'elect' : pct ? 'approve' : 'open', pct, base, quorumPct: a.quorumPct || 0,
    noticeMin, noticeOwn: Boolean(a.docsNotice) && a.docsNotice >= noticeMin, noticeStated: false, noticeMax: 90, noticeLaw: '', voteLaw: share?.cite ?? '', law: share?.cite ?? '', says: '', named: true,
    fromDocs: !fromLaw && Boolean(docsPct), byDocs: !fromLaw && Boolean(docsPct), recorded: m.kind === 'amendment' ? amendmentLaw(a.state, condo)?.cite ?? '' : '', unclear,
    emergency: null, paper: false, petition: null, after: '', dues: false, loan: false, byShare: false, dueMin: 0, dueMax: 0, dueLump: false, dueLaw: '',
  };
}

export function motionThreshold(plan, homes) {
  const n = homes.length, q = plan.quorumPct ? ` ${pctText(plan.quorumPct)} of the homes must take part for the result to count.` : '';
  if (plan.elect) return [`Seats to fill: ${plan.motion.seats || 1}. Candidates: ${plan.motion.candidates.join(', ')}. The most votes win.${q}`];
  if (plan.mode === 'open') return [`We count one vote per home. No percentage has been settled, so the board announces whether it carried after the count.${q}`];
  const src = plan.voteLaw || 'our governing documents';
  return plan.base === 'all'
    ? [`It passes only if ${pctText(plan.pct)} of all homes approve: ${homesNeeded(n, plan.pct)} of ${n} (${src}). Not voting has the same effect as voting no.${q}`]
    : [`It passes if ${pctText(plan.pct)} of the votes cast approve (${src}). Homes that do not vote are not counted.${q}`];
}

const meeting = (mt) => (mt ? [`Meeting: ${mt.when}`, ...(mt.url ? [`Join: ${mt.url}`] : []), ...(mt.phone ? [`By phone: ${mt.phone}`] : []), ''] : []);
const how = (c, plan) => plan.secretLaw ? `Voting is by secret ballot (${plan.secretLaw}). The independent inspector of elections sends your ballot and instructions separately.`
  : plan.elect ? 'Vote by signing a paper ballot and returning it to the board, or at the meeting. Your page has the ballot.'
    : c.data.online ? 'Vote on your own page, before or during the meeting.' : 'Sign the ballot on your page and return it to the board, or vote at the meeting.';

/** 业主信的正文。kind 沿用摊派那套名字：levy = 结果（通过或选举结果），failed = 没通过。 */
export function motionBody(kind, c, plan, homes, m = {}) {
  const d = c.data, x = d.motion, what = motionTopic(x), count = d.result?.text ? ` The count: ${d.result.text}.` : '';
  switch (kind) {
    case 'notice': return [
      x.kind === 'election' ? 'There will be an owners’ meeting to elect the board.' : x.kind === 'removal' ? `There will be an owners’ meeting to vote on removing ${clean(x.person)} from the board.` : x.kind === 'amendment' ? 'There will be an owners’ meeting to vote on this change to the governing documents:' : 'There will be an owners’ meeting to vote on this proposal:',
      ...(x.kind === 'amendment' || x.kind === 'other' ? ['', x.text] : []), '', ...(d.reason ? [`${clean(d.reason)}.`, ''] : []),
      ...motionThreshold(plan, homes), '', ...meeting(d.meeting), how(c, plan),
    ].join('\n').trim();
    case 'levy': return x.kind === 'election' ? `The board election is over. ${d.result?.text ?? ''}`.trim()
      : `${plan.mode === 'open' ? 'No percentage was settled for this vote, and the board announces that it carried. ' : ''}${x.kind === 'removal' ? `The owners voted to remove ${clean(x.person)} from the board.` : x.kind === 'amendment' ? 'The change to the governing documents was approved.' : 'The proposal was approved.'}${count}${plan.recorded ? `\n\nIt does not take effect until it is recorded in the county records (${plan.recorded}). The board will record it.` : ''}`;
    case 'failed': return `The vote on ${what} did not pass.${count}\n\nNothing changes.`;
    case 'withdrawn': return `The board has withdrawn ${what}. There is no vote.${m.next ? ` ${clean(m.next)}.` : ''}`;
    default: throw new Error(`unknown motion letter ${kind}`);
  }
}

export function motionBallot(c, plan, p) {
  const x = c.data.motion;
  return [
    clean(c.hoa_name) || 'The association', `Ballot: ${motionTitle(x)}`, '',
    ...(x.kind === 'election' ? [`Vote for up to ${x.seats || 1}:`, ...x.candidates.map((n) => `[  ] ${n}`)] : [x.kind === 'removal' ? `Remove ${clean(x.person)} from the board` : x.text, '', '[  ] I approve      [  ] I do not approve']),
    '', `Home: ${clean(p.unit)}`, '', 'Owner’s name: ______________________________', '', 'Signature: _________________________________   Date: ______________', '',
    `Return it to the board${c.data.meeting ? ` before the end of the meeting on ${c.data.meeting.when}` : ''}. One ballot per home.`,
  ].join('\n');
}

/** 选举计票：counts 和 candidates 一一对应。同票卡在最后一席时不替他们定。 */
export function electionResult(motion, counts) {
  const rows = motion.candidates.map((name, i) => ({ name, n: counts[i] })).sort((a, b) => b.n - a.n);
  const seats = motion.seats || 1, cut = rows[seats]?.n, won = rows.slice(0, seats).filter((r) => r.n > 0 && r.n !== cut);
  const tie = rows.length > seats && rows[seats - 1].n === cut;
  return `Votes: ${rows.map((r) => `${r.name} ${r.n}`).join(', ')}. Elected: ${won.map((r) => r.name).join(', ') || 'no one yet'}.${tie ? ' There is a tie for the last seat, which your documents say how to settle.' : ''}`;
}
