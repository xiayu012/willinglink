// 两个功能共用的一份「HOA 要做的事」（jimmy 2026-12-12 和 ChatGPT 讨论定的）：
// 1. Make your HOA fulfill its financial obligations：联合邻居要求董事会履行法定财务义务（走联名信流程 [FG-SM]）。
// 2. Injunctive relief（放在 ADR 旁边）：前面不管用时，业主请求法院命令 HOA 履行。
// 原话：「要完成的事项」和「推动事项完成的机制」分开；事项清单、法律依据、证据、往来邮件都继承，业主不用重填。
// 是业主去申请法院命令，FretGone 自己不能下命令。
//
// 只写核对过条文的州：加州 Civil Code §5550 / §5560 / §5300 / §5565（储备金）、§5930 / §5935 / §5950（起诉前先 ADR）。
// 其它州不编条文号：小字说大意（State laws may require…），浮层里说「各州和章程不一样，先核对」。

import { MEETING_STATES } from './special-meeting-states.mjs';

export const OBLIGATION_STATES = MEETING_STATES;

const CALIFORNIA_DUTIES = [
  {
    id: 'reserve-study',
    label: 'Study the reserves',
    text: 'Have a reserve study done, with a visual inspection of the major components, at least every three years, and review it every year',
    cite: 'Civil Code §5550',
  },
  {
    id: 'funding-plan',
    label: 'Adopt a funding plan',
    text: 'Adopt a reserve funding plan at an open board meeting, with the date and amount of any change in regular or special assessments',
    cite: 'Civil Code §5560',
  },
  {
    id: 'budget-report',
    label: 'Tell owners in the budget report',
    text: 'Include in the annual budget report a summary of the funding plan, any special assessment it expects, and why any major repair is being put off',
    cite: 'Civil Code §5300',
  },
  {
    id: 'reserve-summary',
    label: 'Show the reserve shortfall',
    text: 'Disclose how much the reserves should hold, how much they hold, the percent funded, and the shortfall per home',
    cite: 'Civil Code §5565',
  },
];

const GENERAL_DUTIES = [
  { id: 'reserve-study', label: 'Study the reserves', text: 'Have a current reserve study done and review it every year' },
  { id: 'funding-plan', label: 'Adopt a funding plan', text: 'Adopt a plan to fund the reserves, with the date and amount of any change in dues or special assessments' },
  { id: 'budget-report', label: 'Tell owners in the budget', text: 'Tell owners in the annual budget what the funding plan is, any special assessment it expects, and why any major repair is being put off' },
  { id: 'reserve-summary', label: 'Show the reserve shortfall', text: 'Disclose how much the reserves should hold, how much they hold, and the shortfall per home' },
];

/** 这个州要 HOA 做的财务事项。加州有条文；其它州是大意，intro 里说清要核对。 */
export function financialDuties(state) {
  if (state === 'California') {
    return { intro: 'California law requires your HOA to:', duties: CALIFORNIA_DUTIES, cited: true };
  }
  return {
    intro: 'State laws may require your HOA to do these, and your governing documents may too. Check which apply to you before you rely on them.',
    duties: GENERAL_DUTIES,
    cited: false,
  };
}

/** 写进信里的一行：加州带条文号，其它州只有事项本身。联名信每项不超过 300 字（special-meeting.mjs 的解析上限）。 */
export const dutyLine = (d) => (d.cite ? `${d.text} (${d.cite})` : d.text);

/**
 * 联名信模板（和 special-meeting-preview 的 letter 模板同一种格式，收信程序 parseSpecialMeetingBody 照常解析）。
 * @param {{ community?: string, items?: string[], deliverBy?: string, name?: string, home?: string }} [p]
 */
export function obligationsLetterDraft({ community = '', items = [], deliverBy = '', name = '', home = '' } = {}) {
  return [
    'Hello FretGone,',
    '',
    `Community name: ${community}`.trimEnd(),
    'What we ask the board (one per line):',
    ...(items.length ? items.map(i => `- ${i}`) : ['- ']),
    '',
    `Deliver by (for example the date of the board vote, if any): ${deliverBy}`.trimEnd(),
    '',
    `Your name: ${name}`.trimEnd(),
    `Your home (address or unit): ${home}`.trimEnd(),
  ].join('\n');
}

export const obligationsLetterSubject = (state, ref) => `Joint letter to the board — ${state} HOA [FG-SM-${ref}]`;

// ---- Injunctive relief：请求法院命令 HOA 履行 ----

/** 首页浮层陈列的步骤。加州：先 ADR（§5930），Request for Resolution 30 天（§5935），起诉附证明（§5950）。 */
export function injunctiveRoute(state) {
  if (state === 'California') {
    return {
      headline: 'A California superior court can order your HOA to do what the Davis-Stirling Act or your governing documents require. Before you ask, the law makes you offer ADR first.',
      steps: [
        {
          title: 'Offer ADR first',
          text: 'Before asking a court for an order, you must try alternative dispute resolution, such as mediation (Civil Code §5930). Our free ADR can be that step.',
        },
        {
          title: 'Send a Request for Resolution',
          text: 'Give the HOA a written request that describes the dispute and offers ADR. If it does not accept within 30 days, the offer counts as refused (Civil Code §5935).',
        },
        {
          title: 'Ask the court for an order',
          text: 'File in superior court asking for an order (injunctive relief), with a certificate that ADR was completed or the HOA refused it (Civil Code §5950). If the harm cannot wait, do not start here: ask for a temporary order right away with our urgent papers (Ask a court to pause work that cannot be undone).',
        },
        {
          title: 'Bring the record',
          text: 'The duties, your letters, the signatures, and every answer from the HOA. Give us the reference of your joint letter and its list and signatures carry over, so you do not start over.',
        },
      ],
    };
  }
  return {
    headline: 'A court can order your HOA to do what the law or your governing documents require. This is called injunctive relief. The steps before it differ by state and by your governing documents. If something is about to be cut down, torn out or built and cannot be put back, use Ask a court to pause work that cannot be undone instead.',
    steps: [
      {
        title: 'Put the demand in writing',
        text: 'List exactly what the HOA must do and why. Keep a copy and proof of the date it was delivered.',
      },
      {
        title: 'Take the required steps first',
        text: 'Many states and governing documents require notice, mediation, or another dispute step before you sue. Check yours. Our free ADR can be that step.',
      },
      {
        title: 'Ask the court for an order',
        text: "File in your state's general trial court, asking it to order the HOA to act. This is usually done with a lawyer.",
      },
      {
        title: 'Bring the record',
        text: 'The duties, your letters, the signatures, and every answer from the HOA. Give us the reference of your joint letter and its list and signatures carry over, so you do not start over.',
      },
    ],
  };
}

export const INJUNCTIVE_TAG = /\[FG-IR-([a-z0-9]{6,12})\]/i;
export const injunctiveSubject = (state, ref) => `Injunctive relief — ${state} [FG-IR-${ref}]`;

/**
 * 浮层发给 FretGone 的信（没填的行照样留标签，收信程序按标签读）。
 * @param {{ hoa?: string, orders?: string[], earlier?: string, tried?: string, name?: string, home?: string }} [p]
 */
export function injunctiveDraft({ hoa = '', orders = [], earlier = '', tried = '', name = '', home = '' } = {}) {
  return [
    'Hello FretGone,',
    '',
    `HOA name: ${hoa}`.trimEnd(),
    'What the court should order the HOA to do (one per line):',
    ...(orders.length ? orders.map(o => `- ${o}`) : ['- ']),
    '',
    `Earlier FretGone reference (joint letter, IDR or ADR), if any: ${earlier}`.trimEnd(),
    `What I already tried: ${tried}`.trimEnd(),
    '',
    `Your name: ${name}`.trimEnd(),
    `Your home (address or unit): ${home}`.trimEnd(),
  ].join('\n');
}
