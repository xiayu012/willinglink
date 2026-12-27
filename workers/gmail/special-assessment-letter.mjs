// 特别摊派里不碰网络、数据库和密钥的部分（2026-12-23）：分钱、计票、信的正文。功能页在浏览器里也用它写信，所以不能引 special-assessment-link.mjs。
// 规矩见 special-assessment.mjs 开头。
import { human } from './dates.mjs';
import { loanCost, termText } from './loan-rules.mjs';
import { motionBallot, motionBody, motionThreshold, motionTopic } from './owner-motion.mjs';
import { homesNeeded, meets, pctText } from './special-assessment-rules.mjs';

export const t = (x) => String(x ?? '').trim();
export const bare = (x) => t(x).replace(/[.\s]+$/, '');
const end = (x) => (/[.!?]$/.test(t(x)) ? t(x) : `${t(x)}.`);
export const cap = (x) => t(x).replace(/^[a-z]/, (l) => l.toUpperCase());
export const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Math.round(Number(n) * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const cents = (n) => Math.round(n * 100);

// ---- 分钱 ----
/** 把总额按份额分到每户，分文不差：零头一分一分给排在前面的。 */
export function split(total, weights) {
  const all = weights.reduce((a, b) => a + b, 0);
  const sum = cents(total);
  if (!all) return weights.map(() => 0);
  const out = weights.map((w) => Math.floor((sum * w) / all + 1e-7));
  let left = sum - out.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % out.length) if (weights[i] > 0) { out[i]++; left--; }
  return out.map((c) => c / 100);
}
export function addMonths(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last), 12)).toISOString().slice(0, 10);
}
/** 一户的分期：每月一次，零头放第一期。 */
export function schedule(share, n, first) {
  const each = split(share, Array.from({ length: n }, () => 1));
  return each.map((amount, i) => ({ due: addMonths(first, i), amount }));
}
/** 一户的账：付的钱先抵最早到期的那一期。 @param {{ due: string, amount: number }[]} rows @param {number} paid @param {string} today */
export function homeAccount(rows, paid, today) {
  let left = cents(paid);
  const total = rows.reduce((a, r) => a + cents(r.amount), 0);
  const lines = rows.map((r) => { const c = cents(r.amount); const use = Math.min(left, c); left -= use; return { due: r.due, amount: r.amount, open: (c - use) / 100 }; });
  const open = lines.filter((l) => l.open > 0);
  const late = open.filter((l) => l.due < today);
  return { lines, paid, balance: Math.max(0, total - cents(paid)) / 100, overdue: late.reduce((a, l) => a + cents(l.open), 0) / 100, lateSince: late[0]?.due ?? '', next: open.find((l) => l.due >= today) ?? null };
}

// ---- 计票 ----
/**
 * votes：每户最多一张真票（打算不算）。homes 里 weight 是这户的票数或份额。
 * done：投票结束了没有。没结束时只报“已经够了”或“已经不可能了”，不提前宣布。
 * @param {any} plan @param {{ home: string, weight: number }[]} homes @param {{ home: string, yes: boolean }[]} votes @param {boolean} done @param {{ yes: number, no: number } | null} totals
 */
export function tally(plan, homes, votes, done = false, totals = null) {
  const weight = new Map(homes.map((h) => [h.home, h.weight]));
  const all = homes.reduce((a, h) => a + h.weight, 0);
  let yes = 0; let no = 0; let cast = 0;
  if (totals) { yes = totals.yes; no = totals.no; cast = yes + no; } else for (const v of votes) { const w = weight.get(v.home); if (w === undefined) continue; if (v.yes) yes += w; else no += w; cast++; }
  const voted = yes + no;
  const quorum = !plan.quorumPct || meets(voted, all, plan.quorumPct);
  let outcome = 'open';
  if (plan.mode === 'reject') {
    if (plan.base === 'all' ? meets(no, all, plan.pct) : done && voted > 0 && meets(no, voted, plan.pct)) outcome = 'failed';
    else if (done) outcome = 'passed';
  } else if (plan.mode === 'approve') {
    if (plan.base === 'all') {
      if (meets(yes, all, plan.pct) && quorum) outcome = 'passed';
      else if (done || !meets(all - no, all, plan.pct)) outcome = 'failed';
    } else if (done) outcome = quorum && voted > 0 && meets(yes, voted, plan.pct) ? 'passed' : 'failed';
  }
  return { yes, no, cast, homes: homes.length, all, voted, quorum, outcome };
}
const equal = (homes) => homes.every((h) => Math.abs(h.weight - homes[0].weight) < 1e-9);
const num = (n) => String(Math.round(n * 100) / 100);
/** 人话的票数：按户就说几户，按份额就说百分之几。 */
export function countText(homes, r) {
  if (equal(homes)) { const w = homes[0]?.weight || 1; return `${num(r.yes / w)} for, ${num(r.no / w)} against, ${num((r.all - r.voted) / w)} not voting, out of ${homes.length} homes`; }
  const p = (x) => `${num((x / r.all) * 100)} percent`;
  return `${p(r.yes)} for, ${p(r.no)} against, ${p(r.all - r.voted)} not voting`;
}

/** 门槛那几句：要多少、按谁算、不投票算什么。董事页、业主页、信都用这一份。 */
export function thresholdLines(plan, homes) {
  if (plan.motion) return motionThreshold(plan, homes);
  const n = homes.length;
  const k = homesNeeded(n, plan.pct);
  const same = n > 0 && equal(homes);
  const src = plan.byDocs ? 'our governing documents' : plan.voteLaw;
  if (plan.mode === 'approve') {
    const quorum = plan.quorumPct ? ` ${cap(pctText(plan.quorumPct))} of ${plan.quorumPct === 100 ? 'the' : 'all'} votes must be cast for the result to count.` : '';
    return plan.base === 'all'
      ? [`It passes only if ${pctText(plan.pct)} of all ${same ? 'homes' : 'ownership votes'} approve${same ? `: ${k} of ${n}` : ''} (${src}). That is counted against every home, not only those who take part, so not voting has the same effect as voting no.${quorum}`]
      : [`It passes if ${pctText(plan.pct)} of the votes cast approve (${src}). Homes that do not vote are not counted, so those who vote decide.${quorum}`];
  }
  if (plan.mode === 'reject') return [plan.base === 'all'
    ? `It takes effect unless ${pctText(plan.pct)} of all ${same ? 'homes' : 'ownership votes'} reject it${same ? `: ${k} of ${n}` : ''} (${src}). Not voting has the same effect as letting it stand.`
    : `It takes effect unless ${pctText(plan.pct)} of the votes at the meeting reject it (${src}). Homes that do not take part are not counted.`];
  return [`The board decides this at an open meeting${plan.law ? ` (${plan.law})` : ''}. Owners may attend and speak before the board votes.`];
}

/**
 * 董事点头前要先听到的三样：门槛、网上点的算不算票（为什么）、还有哪些没弄清。网页和 AI 两条路的那封信都带上。
 * said：分母是不是本人说过的（没说过时我们按全体算）。
 */
export function voteBrief(plan, data, homes, said = false) {
  const threshold = thresholdLines(plan, homes);
  if (plan.motion) return { threshold, unclear: plan.unclear, counts: plan.secretLaw
    ? `Nothing owners click here is a vote. ${plan.secretLaw} requires a secret ballot: the association has to run it with its own independent inspector and envelopes, and we only record the totals.`
    : plan.elect ? 'Nobody votes for candidates on this web page: owners sign a paper ballot or vote at the meeting, and you enter each candidate’s count.'
      : data.online ? 'Clicks on each home’s page are counted as votes, because you told us your documents or state law allow online voting. We have not checked that ourselves.'
        : 'A click on the web page is only what an owner intends, not a vote, because we have not been told that your documents or state law allow online voting. What counts is a signed ballot returned to you, or a vote at the meeting, and you record it.' };
  const counts = plan.mode === 'board'
    ? 'This is not an owners’ vote: the board decides at the meeting, and anything owners click or sign is only their view.'
    : plan.secret
      ? 'Nothing owners click here is a vote. This state requires a secret ballot: the association has to run it with its own independent inspector and envelopes, and we only record the totals.'
      : plan.paper
        ? 'A click on the web page is only what an owner intends. State law wants paper ballots here: owners sign one and you record it.'
        : data.online
          ? 'Clicks on each home’s page are counted as votes, because you told us your documents or state law allow online voting. We have not checked that ourselves.'
          : 'A click on the web page is only what an owner intends, not a vote, because we have not been told that your documents or state law allow online voting. What counts is a signed ballot returned to you, or a vote at the meeting, and you record it.';
  const unclear = [];
  if (data.docs === 'silent') unclear.push('Whether your governing documents require an owners’ vote on this, and at what percentage.');
  if (data.docs === 'vote') {
    if (!data.quorumPct) unclear.push('Whether your documents set a quorum (how many homes must take part).');
    else if (!plan.byDocs) unclear.push('The quorum you gave is not applied: the state’s rule governs this vote.');
    if (!said) unclear.push('Whether your documents count the percentage against all homes or only the votes cast. We count all homes.');
  }
  if (!plan.noticeOwn) unclear.push(`Whether your documents ask for more than ${plan.noticeMin} days’ notice of the meeting.`);
  if (!data.byShare) unclear.push('Whether your documents weigh votes by ownership share. We count one vote per home.');
  return { threshold, counts, unclear };
}

// ---- 给业主的信 ----
export const greet = (p) => (p.name ? `Dear ${bare(p.name)},` : 'Dear owner,');
export const signOff = (c) => { const d = c.data; return ['', 'Sincerely,', ...[d.name && `${bare(d.name)}${d.role ? `, ${bare(d.role)}` : ''}`, `For the board of ${bare(c.hoa_name) || 'the association'}`].filter(Boolean)]; };
export const raise = (d) => Math.max(0, d.total - (d.reserves || 0));
/** 还没报总价时留空给他填，不写“$0”（2026-12-23，13or285 线上实测）。 */
const costLine = (d) => !(d.total > 0) ? 'The cost is $____________.' : `The cost is ${usd(d.total)}.${d.reserves ? ` ${usd(d.reserves)} comes from reserves, so owners are asked for ${usd(raise(d))} together.` : ''}`;
/**
 * 协会贷款（d.loan = { rate, months, spend }，2026-12-23）：协会借 raise(d)，各户按月还。月供先按份额分到各户再乘期数，所以每个月一样多、分文不差。
 * 信里把利息和总共要还多少写出来，业主才知道分月还比一次交清多花多少。
 */
export const loanOf = (d) => (d.loan ? { ...d.loan, amount: raise(d), ...loanCost(raise(d), d.loan.rate, d.loan.months) } : null);
/** 各户总共要交多少：贷款的连利息。 */
export const owed = (d) => loanOf(d)?.total ?? raise(d);
export const loanLines = (d) => {
  const l = loanOf(d);
  if (!l) return [];
  return [
    'The association would borrow the money and repay it over time, so no home pays its whole share at once.', '',
    `Loan: up to ${usd(l.amount)}`, `Interest: up to ${l.rate} percent a year`, `Term: ${termText(l.months)}`,
    `Assessment to repay it: about ${usd(l.monthly)} a month from all homes together, for ${termText(l.months)}`, `Total repaid: ${usd(l.total)}, of which ${usd(l.interest)} is interest`,
    ...(l.spend ? ['', `How the money will be spent: ${end(l.spend)}`] : []), '',
    'The association is the borrower, not each owner. As security, the lender may take the association’s right to collect these assessments. The board may sign for these terms or better ones. If the lender wants more, the board has to come back to the owners first.',
  ];
};
/** 一户分月还的那几行：每月多少、共几个月、比一次交清多付多少利息。 */
export function loanHome(d, rows, share) {
  const total = Math.round(rows.reduce((a, r) => a + r.amount, 0) * 100) / 100;
  return [`${usd(rows[0].amount)} a month for ${termText(rows.length)}, from ${human(rows[0].due)} to ${human(rows[rows.length - 1].due)}`, `That is ${usd(total)} in all: ${usd(share)} for the work and ${usd(Math.max(0, total - share))} in interest.`];
}
export const payLine = (d) => (d.howToPay ? [`How to pay: ${end(d.howToPay)}`] : []);
export const split1 = (rows) => (rows.length === 1 ? [`${usd(rows[0].amount)}, due ${human(rows[0].due)}`] : rows.map((r, i) => `${i + 1}. ${usd(r.amount)}, due ${human(r.due)}`));
const LATE = 'If a payment is missed, the board may add the late charges, collection costs and lien that our governing documents and state law allow, and the unpaid part falls on the other homes until it is paid. A written payment plan before the date avoids that.';

/** 每月会费（d.dues = { now, monthly, lines }，2026-12-23）：信里怎么叫这件事。 */
export const topicOf = (d) => (d.motion ? motionTopic(d.motion) : d.dues ? 'the monthly dues' : d.loan ? `the association loan for ${bare(d.project)}` : `the special assessment for ${bare(d.project)}`);
const meetingLines = (mt) => (mt ? [`Meeting: ${mt.when}`, ...(mt.url ? [`Join: ${mt.url}`] : []), ...(mt.phone ? [`By phone: ${mt.phone}`] : []), ''] : []);
const DUES_LATE = 'These dues apply to every home, whether or not it agreed with the amount. If a home does not pay, the board follows the same steps as for any unpaid dues, with the late charges, collection costs and lien that our governing documents and state law allow. Anyone who has trouble paying should write to the board before the due date.';

/** 缴款信里的贷款条款：董事会签下来的那份（条款变好了会先在页面上改过来）。 */
const loanFinal = (d) => { const l = loanOf(d); return [`The association is borrowing ${usd(l.amount)} at ${l.rate} percent a year, repaid over ${termText(l.months)}. All homes together repay ${usd(l.total)}, of which ${usd(l.interest)} is interest.`, ...(l.spend ? ['', `How the money will be spent: ${end(l.spend)}`] : [])]; };

/** 会费的几封信。不通过就照旧交原来的数：这是法条说的“上次批准的预算接着用”，没读到法条的州也是同一个结果，因为新数没定下来。 */
function duesBody(kind, c, plan, homes, m) {
  const d = c.data;
  const { now, monthly, lines } = d.dues;
  const change = `${usd(monthly)} a month${d.byWeight ? ' on average' : ' for each home'}`;
  const was = now > 0 ? `${usd(now)} a month` : '';
  const budget = lines ? ['The yearly budget behind it:', t(lines), ''] : [];
  const share = d.byWeight ? 'Each home pays by its share of the whole, and yours is shown below.' : '';
  switch (kind) {
    case 'notice': return [
      `The board proposes monthly dues of ${change}, starting ${human(d.dueOn)}.${was ? ` They are ${was} today.` : ''}${share ? ` ${share}` : ''}`, '',
      ...(d.reason ? [end(cap(d.reason)), ''] : []), ...(d.ifNot ? [end(cap(d.ifNot)), ''] : []), ...budget,
      ...thresholdLines(plan, homes), ...(plan.after ? [plan.after] : []), '', ...meetingLines(d.meeting),
      ...(plan.mode !== 'board' && plan.secret ? ['Voting is by secret ballot. The independent inspector of elections sends your ballot and instructions separately.', ''] : []),
      `If it ${plan.mode === 'approve' ? 'passes' : plan.mode === 'reject' ? 'stands' : 'is adopted'}, this is the amount every home pays until it is changed the same way. If it ${plan.mode === 'approve' ? 'does not pass' : plan.mode === 'reject' ? 'is rejected' : 'is not adopted'}, dues stay as they are.`,
    ].join('\n').trim();
    case 'levy': return [
      `${plan.mode === 'board' ? 'The board has adopted the new monthly dues.' : plan.mode === 'reject' ? 'The new monthly dues stand. Owners did not reject them.' : 'Owners approved the new monthly dues.'}${d.result?.text ? ` The count: ${d.result.text}.` : ''}`, '',
      `From ${human(d.dueOn)}, dues are ${change}.${was ? ` Until then they stay at ${was}.` : ''}${share ? ` ${share}` : ''}`, '', DUES_LATE,
      ...(plan.petition ? ['', `Owners with ${plan.petition.pct} percent of the votes may ask in writing for an owner vote within ${plan.petition.days} days after the board acted (${plan.law}).`] : []),
      ...(plan.after && c.state === 'Utah' ? ['', plan.after] : []),
    ].join('\n');
    case 'failed': return [
      `The new monthly dues were not adopted.${d.result?.text ? ` The count: ${d.result.text}.` : ''}`, '',
      `Dues stay ${was ? `at ${was}` : 'as they are'}, and the association can do only what that pays for.${d.ifNot ? ` ${end(cap(d.ifNot))}` : ''}`, '',
      m.next ? end(m.next) : 'Owners can take this up again at any time. If you voted no, or did not vote, please tell the board what amount you would support. Your page has a place for it.',
    ].join('\n');
    case 'withdrawn': return [`The board has withdrawn the proposed change to the monthly dues.`, '', `Dues stay as they are and there is no vote.${m.next ? ` ${end(cap(m.next))}` : ''}`].join('\n');
    default: throw new Error(`unknown dues letter ${kind}`);
  }
}

/** 董事会自己就能定时，前面没有“没通过就怎样”那句，光一句“屋顶会继续漏”接在付款后面看不懂。 */
const ifNotText = (x, vote) => (!t(x) ? '' : vote || /^(if|without|unless)\b/i.test(t(x)) ? ` ${end(cap(x))}` : ` If the work is not done: ${end(t(x).replace(/^(The|It|We|Our|A|An)\b/, (m) => m.toLowerCase()))}`);

/** 信的正文（全体一样，董事能改）。每户自己那几行由 personal() 接在后面。 */
export function sharedBody(kind, c, plan, homes, m = {}) {
  const d = c.data;
  if (d.motion) return motionBody(kind, c, plan, homes, m);
  if (d.dues) return duesBody(kind, c, plan, homes, m);
  const what = bare(d.project);
  const loan = loanLines(d);
  const why = [`${d.reason ? `${end(cap(d.reason))} ` : ''}${costLine(d)}`, ...(loan.length ? ['', ...loan] : [])];
  const thing = d.loan ? 'loan and special assessment' : 'special assessment';
  switch (kind) {
    case 'notice': {
      const mt = d.meeting;
      const vote = plan.mode !== 'board';
      return [
        `The board proposes ${d.loan ? 'an association loan, repaid by a monthly special assessment,' : 'a special assessment'} to pay for ${what}.`, '', ...why, '',
        ...thresholdLines(plan, homes), '',
        ...(mt ? [`Meeting: ${mt.when}`, ...(mt.url ? [`Join: ${mt.url}`] : []), ...(mt.phone ? [`By phone: ${mt.phone}`] : []), ''] : []),
        ...(vote && plan.secret ? ['Voting is by secret ballot. The independent inspector of elections sends your ballot and instructions separately.', ''] : []),
        `If it ${plan.mode === 'approve' ? 'passes' : plan.mode === 'reject' ? 'stands' : 'is adopted'}, ${d.loan ? 'each home pays the monthly amount shown below' : 'each home owes the share shown below, on the dates shown'}.${vote ? ` If it ${plan.mode === 'approve' ? 'does not pass' : 'is rejected'}, nothing is charged, and the problem remains.` : ''}${ifNotText(d.ifNot, vote)}`,
      ].join('\n').trim();
    }
    case 'levy': {
      const r = d.result;
      return [
        plan.mode === 'board' ? `The board has adopted ${d.loan ? 'an association loan and the' : 'a'} special assessment to pay for ${what}.` : plan.mode === 'reject' ? `The ${thing} for ${what} ${d.loan ? 'stand. Owners did not reject them' : 'stands. Owners did not reject it'}.` : `Owners approved the ${thing} for ${what}.`,
        ...(r?.text ? [`The count: ${r.text}.`] : []), '', costLine(d), '', ...(d.loan ? [...loanFinal(d), ''] : []), LATE,
        ...(plan.petition ? ['', `Owners with ${plan.petition.pct} percent of the votes may ask in writing for an owner vote within ${plan.petition.days} days after the board acted (${plan.law}).`] : []),
      ].join('\n');
    }
    case 'emergency': return [
      `The board has adopted an emergency special assessment to pay for ${what}.`, '',
      `Why it could not wait: ${end(d.emergencyWhy)}`, '', costLine(d),
      `The money will be used only for this.${plan.emergency?.law ? ` The board acted under ${plan.emergency.law}.` : ' The board acted under our governing documents.'}`, '', LATE,
    ].join('\n');
    case 'failed': return [
      `The ${thing} for ${what} ${d.loan ? 'were' : 'was'} not adopted.${d.result?.text ? ` The count: ${d.result.text}.` : ''}`, '',
      `Nothing is charged${d.loan ? ' and the association does not borrow' : ''}. The work is still needed.${d.ifNot ? ` ${end(cap(d.ifNot))}` : ''}`, '',
      ...(m.next ? [end(m.next)] : ['The board will come back with another way to pay for it. If you voted no, or did not vote, please tell the board what would have changed your answer. Your page has a place for it.']),
    ].join('\n');
    case 'withdrawn': return [
      `The board has withdrawn the proposed ${thing} for ${what}.`, '', `Nothing is charged and there is no vote.${m.next ? ` ${end(cap(m.next))}` : ''}`,
    ].join('\n');
    case 'final': return [
      `The work is finished: ${what}.`, '', `It cost ${usd(m.spent)}. The ${d.loan ? 'loan' : 'special assessment'} was for ${usd(raise(d))}${d.reserves ? `, with ${usd(d.reserves)} from reserves` : ''}.`,
      ...(m.left > 0 ? ['', `${usd(m.left)} is left. ${m.leftUse ? end(cap(m.leftUse)) : 'The board will say in writing how it is returned or used.'}`] : []),
      '', 'The invoices are part of the association’s records, and you may ask the board to see them.',
    ].join('\n');
    default: throw new Error(`unknown letter ${kind}`);
  }
}

/** 能打印、签名、交回的票。 */
export function ballotText(c, plan, p, share) {
  if (c.data.motion) return motionBallot(c, plan, p);
  const reject = plan.mode === 'reject';
  return [
    bare(c.hoa_name) || 'The association', ...(c.data.dues
      ? ['Ballot: monthly dues', '', `Proposed: ${usd(c.data.dues.monthly)} a month, from ${human(c.data.dueOn)}`, ...(c.data.dues.now ? [`Today: ${usd(c.data.dues.now)} a month`] : []), `This home would pay: ${usd(share)} a month`, '']
      : ['Ballot: special assessment', '', `For: ${bare(c.data.project)}`, `Total from owners: ${usd(raise(c.data))}`, ...(c.data.loan ? [`Paid with an association loan of up to ${usd(raise(c.data))}, at up to ${c.data.loan.rate} percent a year, over ${termText(c.data.loan.months)}`, `This home would pay: ${usd(share / c.data.loan.months)} a month, ${usd(share)} in all`] : [`This home’s share: ${usd(share)}`]), '']),
    `Home: ${bare(p.unit)}`, '', reject ? '[  ] I let it stand      [  ] I reject it' : '[  ] I approve      [  ] I do not approve', '',
    'Owner’s name: ______________________________', '', 'Signature: _________________________________   Date: ______________', '',
    `Return it to the board${c.data.meeting ? ` before the end of the meeting on ${c.data.meeting.when}` : ''}. One ballot per home.`,
  ].join('\n');
}

/** 业主名单并成“户”：同一户几位业主只算一票、只收一份。 */
export function homesOf(owners) {
  const out = new Map();
  for (const p of owners) if (!out.has(p.home)) out.set(p.home, { home: p.home, unit: p.unit || p.home, weight: Number(p.weight) || 1 });
  // 按单元号排：页面好找；零头分给谁也因此固定。
  return [...out.values()].sort((a, b) => a.unit.localeCompare(b.unit, 'en', { numeric: true }) || (a.home < b.home ? -1 : 1));
}
/** 计票用的权重：文件说按产权份额算票才用份额，否则一户一票；钱照样按份额分。 */
export const voteHomes = (c, homes) => (c.data.byShare ? homes : homes.map((h) => ({ ...h, weight: 1 })));
const part = (sum, homes, home) => split(sum, homes.map((h) => h.weight))[homes.findIndex((h) => h.home === home)] ?? 0;
/** 这一户那份工程款，不含利息。 */
export const workShare = (c, homes, home) => part(raise(c.data), homes, home);
export const shareOf = (c, homes, home) => { const l = loanOf(c.data); return l ? Math.round(part(l.monthly, homes, home) * 100 * l.months) / 100 : workShare(c, homes, home); };
/** @returns {{ due: string, amount: number }[]} */
export const rowsOf = (c, homes, home) => c.data.motion ? [] : schedule(shareOf(c, homes, home), c.data.loan?.months || c.data.installments || 1, c.data.dueOn);

/** 功能页上的那封信：还没有名单和会议，先按每户一样多写给所有业主看。 */
export function assessmentNoticeLetter(a, plan) {
  const n = Math.max(1, Number(a.homes) || 1);
  const homes = Array.from({ length: n }, (_, i) => ({ home: String(i), unit: '', weight: 1 }));
  const c = { ref: '', hoa_name: a.hoaName, data: { ...a, project: a.project || 'a repair', meeting: null } };
  const share = split(raise(a), homes.map(() => 1))[0];
  const l = raise(a) > 0 ? loanOf(a) : null;
  const k = Number(a.installments) || 1;
  return ['Dear owners,', '', a.emergency && plan.emergency ? sharedBody('emergency', c, plan, homes) : sharedBody('notice', c, plan, homes), '',
    ...(l && Number(a.homes) > 0 ? [`Each home, split equally: about ${usd(split(l.monthly, homes.map(() => 1))[0])} a month for ${termText(l.months)}. Its share of the work alone is ${usd(share)}.`] : raise(a) > 0 && Number(a.homes) > 0 ? [`Each home’s share, split equally: ${usd(share)}${k > 1 ? `, in ${k} monthly payments` : ''}`] : []),
    ...(a.dueText ? [`${k > 1 || l ? 'First payment due' : 'Due'}: ${bare(a.dueText)}`] : []), ...payLine(a),
    ...(a.contact ? [`Questions: ${bare(a.contact)}`] : []), ...signOff(c)].join('\n');
}

// ---- 单独写给一直不回话的那一户 ----
// 2026-12-23，r/HOA 13or285：波士顿一栋三户小楼，两户已经要出钱修漏水的屋顶，第三户两年没住、嫌贵、再也不回话。发帖人不想闹僵，又准备先由协会垫。
// 全体通知讲的是规矩，这一封讲三条容易走的路：自己找人看一次、说出数字哪里不对、分期付。不回话会怎样只说事实，不吓人。
// 不引条文：各州催缴通知的规矩没逐州读过，只说文件和州法允许的步骤。
/** @param {any} a @param {string} due */
export function quietOwnerLetter(a, due) {
  const n = Number(a.homes) || 0;
  const share = raise(a) > 0 && n > 0 ? usd(split(raise(a), Array.from({ length: n }, () => 1))[0]) : '$____________';
  const what = bare(a.project) || 'the repair';
  return [
    'Hello,', '',
    `We have not been able to reach you about ${what}, and we do not want to settle it without hearing from you.`, '',
    ...(a.reason ? [end(cap(a.reason)), ''] : []),
    `Split equally, your home’s share would be ${share}. If our governing documents divide costs another way, that division applies.`, '',
    `Please choose whichever suits you and answer by ${due}:`,
    '1. Send a contractor you trust to look at it. We will give them access and read what they write before the work is ordered.',
    '2. Tell us which number or which part of the work you disagree with, and we will answer in writing.',
    '3. Tell us what you can pay each month, and we will put a payment plan in writing.',
    '4. If none of these fits, call or write and tell us what would.', '',
    'We are glad to send you the quotes and photos. Please also confirm the mailing address, email and phone number you want us to use.', '',
    `If we do not hear from you, the decision will still be made in the way our governing documents require, and the assessment will apply to every home.${a.fronts ? ' The association may pay your share to the contractor first so the repair is not held up. You would then owe that amount to the association.' : ''}`,
    'An unpaid share can lead to the late charges, collection costs and lien that our governing documents and state law allow. We would much rather agree on a plan with you now.',
    ...(a.contact ? ['', `You can reach us at ${bare(a.contact)}.`] : []), ...signOff({ hoa_name: a.hoaName, data: a }),
  ].join('\n');
}

// ---- 请工程师写明哪些不能等 ----
// 2026-12-23，r/HOA 1k5qhue：新泽西 14 户公寓，屋顶、空调平台、水泥板都进水，工程师报 41.5 万。章程让董事会在紧急时自己摊派，别的要三分之二业主同意。
// 律师要工程师写清楚哪些算紧急，工程师说不做贵的检测就不写，事情卡在这里。能解开的是工程师一封短信：只就已经看到的说，看不出的写明要哪项检测、多少钱。
// 不替他下结论：没有急的也请他照实写。业主会看到这封回信，所以要签名和执照号。
/** @param {any} a @param {string} due */
export function engineerLetter(a, due) {
  const total = Number(a.total) || 0;
  return [
    'Hello,', '',
    `Our board has to decide how to pay for ${bare(a.project) || 'the repair'}${total > 0 ? `, estimated at ${usd(total)}` : ''}.${a.reason ? ` ${end(cap(a.reason))}` : ''}`, '',
    'Work that truly cannot wait and work that can wait for an owner vote follow different rules in our community. A vote can take about two months. We need to know which is which, from you and not from us.', '',
    `Please send us a short signed letter by ${due}, based on what you have already seen. We are not asking for new testing or a full study:`,
    '1. Each item that should not wait two months: where it is, what you saw and when, and what could happen to people or to the building if it waits.',
    '2. For each of those, any temporary step that would make it safe until a vote, and what that step costs.',
    '3. The items that can wait for a vote, and for about how long.',
    '4. The estimated cost of each group, separately.',
    '5. Anything you cannot judge without testing: which test, what it would tell us, and its price.',
    ...(a.state === 'New Jersey' ? ['6. Whether any item is corrective work on the building’s primary load bearing system. If so, whether putting it off would be an imminent or reasonably foreseeable hazard to health or safety, would violate C.52:27D-132.4, or would materially raise the cost. N.J.S.A. § 45:22A-45a asks for a written report on this from an engineer or architect licensed by the State before a board assesses for that work without the owners’ consent.'] : []), '',
    'If nothing is urgent, please say so. We want your own judgment, not a particular answer. Owners will be able to read your letter, so please sign it and add your license number.', '',
    'If you charge for this letter, please tell us the price before you start.',
    ...(a.contact ? ['', `You can reach us at ${bare(a.contact)}.`] : []), ...signOff({ hoa_name: a.hoaName, data: a }),
  ].join('\n');
}

/** 他说了有一户不理人、又不肯出钱（代码判断，AI 填不填都算）。 */
export function hasQuietOwner(said) {
  const x = String(said ?? '');
  const who = '(?:(?:third|second|first|other|one|absent|absentee|remaining|last)(?: \\w+)?(?:[- ]floor)? (?:unit )?(?:owner|neighbor)|one of the owners|unit owner)';
  return new RegExp(`\\b${who}\\b[^\\n]{0,260}\\b(?:won['’]?t (?:even )?(?:talk|answer|respond|reply|return|speak)|will not (?:talk|answer|respond|reply|speak)|(?:is|has been|has gone|went|gone|been) (?:silent|quiet|radio silent|unresponsive)|unresponsive|(?:doesn['’]?t|does not|hasn['’]?t|has not|didn['’]?t|did not|never|stopped|not) (?:answer|respond|reply|return)\\w*|ignor(?:es|ed|ing) (?:us|our|my|every|all|calls|emails)|no (?:reply|response)|can(?:no|['’])t reach)\\b`, 'i').test(x);
}
