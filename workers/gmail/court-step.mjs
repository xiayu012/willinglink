// 开不了会会怎样（2026-12-19 jimmy：“这个太弱了。我们是负能量推动：开不了会，法律就派付费的人来管，逼得大家为了省钱不得不出现”）。
// 只说读过原文的两种手段，没读过的州什么都不写：
//   法院下令开会或选举：owner-powers.mjs 里 hold-meeting 的各州条文（德州那条是业主自己组织选举，不是法院，不算）；
//   董事空缺到凑不齐法定人数时法院派接管人：FL §720.3053/§718.1124、OR ORS 94.642/100.418、MD RP §11B-111.5（HOA）/§11-109.3（共管）。原文核对见 receiver-notice.mjs 和 docs/research/BOARD_VACANCY_LAW_2026-12-13.md。
// 费用写成“从我们大家的会费里出”，这是事实，不是威胁某个人。
import { onWhen } from './dates.mjs';
import { POWERS } from './owner-powers.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

const RECEIVER = {
  Florida: { who: 'any owner', days: 30, cite: 'Fla. Stat. §720.3053 for homeowners associations, §718.1124 for condominiums' },
  Oregon: { who: 'any owner or first mortgagee', days: 45, cite: 'ORS 94.642 for planned communities, ORS 100.418 for condominiums' },
  Maryland: { who: 'any three lot or unit owners', days: 30, cite: 'Md. Code, Real Prop. §11B-111.5 for homeowners associations, §11-109.3 for condominiums' },
};

// 没有法院条、但会员可以自己召集的州（2026-12-19 读原文：N-PCL §604；15 Pa.C.S. §5755(a)）。
const SELF_CALL = {
  Guam: 'When the officer who should call a meeting refuses or neglects to, a Superior Court judge, on good cause shown, may order a stockholder or member to call it by giving the proper notice (18 GCA §2210).',
  'Puerto Rico': 'In a condominium where no director or board can be elected because nobody can or will serve, any owner may ask for a receiver (síndico) to be appointed to do the board’s job. The receiver’s fees go into the common expense budget, so all owners pay them (Condominium Act, Ley 129-2020, art. 57).',
  'New York': 'If the annual election has not happened, New York law (Not-for-Profit Corporation Law §604) requires the board to call a special meeting one month after the date set for it (or 13 months after the last annual meeting if no date is set). If the board does not call it within two weeks, members with 100 votes or 10% of the votes, whichever is less, may demand it in writing themselves.',
  Pennsylvania: 'If the annual or other regular meeting is not called and held within six months after its set time, any member may call it (15 Pa.C.S. §5755(a), nonprofit corporations).',
};

/** 这个州里“开不成会”的法律后果，一段一条；没核对过的州返回空数组。 */
export function courtStep(state) {
  const out = [];
  const m = /** @type {Record<string, any>} */ (POWERS['hold-meeting'].states)[state];
  if (m && state !== 'Texas') {
    out.push(`If our annual meeting or election is not held in time, a court can step in (${m.cite}${m.scope ? `; ${m.scope.replace(/\.$/, '').replace(/^For /, 'for ')}` : ''}). This applies when: ${m.mechanism.trigger} ${m.mechanism.enforcement} ${m.mechanism.consequence} Whatever this costs the association comes out of our dues.`);
  }
  const r = /** @type {Record<string, {who: string, days: number, cite: string}>} */ (RECEIVER)[state];
  if (r) out.push(`If so many board seats are empty that there is no quorum, ${r.who} can give ${r.days} days' notice and then ask a court to appoint a receiver to run the association (${r.cite}). The receiver takes over the board's powers, and all of us pay the receiver's salary, court costs and attorney fees.`);
  const self = /** @type {Record<string, string>} */ (SELF_CALL)[state];
  if (self) out.push(self);
  return out;
}

const t = (x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
export const ANSWER_DAYS = 7;

/** 给全体业主：人不来会怎样，请每个人回一句。回复全部由我们计数（群跟进），谁没回大家看得见。 */
export function ownersTurnoutLetter({ issue = '', when = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, ANSWER_DAYS));
  const step = courtStep(state);
  return [
    hoaName ? `To every owner, ${hoaName}` : 'To every owner',
    '',
    'We cannot decide anything while too few of us show up or serve.',
    ...(t(issue) ? [`${t(issue)}.`] : []),
    'Without a board that can meet, repairs are not approved, the budget is not set and nobody is there to answer.',
    ...(step.length ? ['', ...step.flatMap((x) => [x, '']).slice(0, -1)] : []),
    '',
    `Staying home is the expensive choice. Please reply to all by ${due} with one line:`,
    `1. I will attend${onWhen(when) || ' the meeting'}.`,
    '2. I cannot attend, and I will send a proxy or a written ballot if our documents allow it.',
    '3. I am willing to serve on the board.',
    '',
    'The replies are counted, so we will all see how close we are.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
