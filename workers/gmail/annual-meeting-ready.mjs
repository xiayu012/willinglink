// 年会就在眼前，业主对董事会、对上次表决有疑问，自己也想参选（读帖 2026-12-23，r/fuckHOA 1svmd22，阿拉巴马，周四开会）。
// 会长一人收票、当场宣布“票数够了”又延期十天，从没给人看数字；章程只许一名普通董事，名单上却有五名，有的只是会上举了手；章程写明年会上可以查账，她只肯给纪要。
// 原来的信问“提名截止是哪天”，还请对方两周后答复，那时会都开完了；又替他说“没给大家参选的机会”，他没这么说过。
// 这件事在开会当天由到场的业主办完：账簿摆出来、上次的票数念出来、每个席位由业主投票、两个不参选的人一起数票。
// 所以出两份：开会前给董事会的一封；一页发到每一户门上的，写明那天要问的几句话，谁都能站起来照着念。只给会长写信，别的住户不知道，就办不成。
// 不说谁作弊，不说哪张票无效；法定人数、能不能当场提名、能不能用委托票，各州各章程不同，一律写“按我们的章程”。
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const QUOTES = /^["“”\s]+|["“”\s]+$/g;
const dayOf = (when) => { const d = t(when).replace(/^(on|this|next|coming) /i, ''); return d.length <= 40 && (/\d/.test(d) || /^(mon|tues|wednes|thurs|fri|satur|sun)day\b/i.test(d)) ? d : ''; };
// past 要嵌进“the tally from the …”里，只能是一个短名称（2025 vote on the covenants）。
// 二十帖 1n5voi1：模型填了整句“minutes of the prior meeting do not show …”，拼出一条读不通的要求；是句子就不嵌。
const pastOf = (past) => { const p = t(past).replace(/^the /i, ''); return p.length <= 60 && !/\b(do|does|did|not|never|no|is|are|was|were|has|have|had|cannot)\b|n['’]t\b|[.;:]/i.test(p) ? p : ''; };
const facts = ({ day = '', past = '', seats = '', rule = '', running = '' }) => ({ day: dayOf(day), past: pastOf(past), seats: t(seats), words: String(rule).trim().replace(QUOTES, ''), running: t(running).replace(/^(the|for) /i, '') });

/** 会上要的几件事，两份文书和邻居联署用同一套。 */
export function meetingAsks(p) {
  const { past } = facts(p);
  return [
    'Have the association\'s books, records and papers in the room, so that any owner can look at them',
    ...(past ? [`Bring the ballots, the list of homes that voted and the tally from the ${past}, say how many yes votes were needed and how many there were, and keep every ballot`] : []),
    'Tell every owner before the vote how many seats the bylaws set, which are open, and how each person now serving was elected or appointed',
    'Take nominations from owners at the meeting where our documents allow it, and fill each open seat by a vote of the owners',
    'Let two owners who are not candidates count the votes together with the secretary, read the numbers aloud and write them in the minutes',
    'Tell every owner now how many homes must take part for the meeting to count, and whether a signed proxy is accepted and on what form',
  ];
}

export function meetingReadyLetter({ item = '', hoaName = '', name = '', home = '', ...p }) {
  const { day, seats, words } = facts(p);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `Our annual meeting is ${day ? `on ${day}` : 'coming up'}. I would like every owner to leave it trusting the result. Please do these things at or before the meeting:`,
    ...[...meetingAsks(p), ...(t(item) ? [`Answer in writing: ${t(item)}`] : [])].map((x, i) => `${i + 1}. ${x}.`),
    ...(words ? ['', `Our bylaws say: “${words}”`] : []),
    ...(seats ? ['', `Why I ask about the seats: ${seats}.`] : []),
    '',
    'If you will not do one of these, please tell me before the meeting which one and the provision you rely on. I will ask the same questions at the meeting, and I ask that each question and its answer be written in the minutes.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 发到每一户的一页。 */
// 纽约 N-PCL §609（2026-12-24 读自 nysenate.gov，二十帖 1n5voi1）：已经交出去的委托书原则上随时能收回。
const NY_PROXY = 'If you already signed a proxy and want to change your mind: in an association incorporated under New York’s Not-for-Profit Corporation Law, a proxy can be revoked by the member who signed it, except as §609 provides. Tell the association in writing, and give a new proxy or come yourself. Check our bylaws for the form to use.';

export function meetingPageForNeighbors({ hoaName = '', name = '', home = '', state = '', ...p }) {
  const { day, past, running } = facts(p);
  const say = [
    '"I move that two owners who are not candidates count the votes with the secretary, and that the numbers be read aloud and written in the minutes."',
    '"I ask that the books, records and papers be put on the table now, so that any owner can look at them."',
    ...(past ? [`"I ask the board to read out the count from the ${past}: how many homes voted, how many said yes, and how many were needed. If the board cannot show that count, I move that owners ask for a new vote, with a ballot to every home."`] : []),
    '"Before we vote, please read out how many seats the bylaws set and which ones are open. I move that owners fill each open seat by a vote."',
    '"Please write in the minutes each question that was not answered."',
  ];
  return [
    `To every home${hoaName ? ` in ${t(hoaName)}` : ''}`,
    '',
    `Our annual meeting is ${day ? `on ${day}` : 'coming up'}. This is the day owners choose the board and can ask to see the records. Please come. It counts only if enough homes take part.`,
    ...(running ? ['', `I am running for ${running}, and I would be glad to have your vote.`] : []),
    '',
    'If you cannot come: ask the board today whether a signed proxy is accepted and for the form, and give it to a neighbor you trust. A text or an email saying yes may not count.',
    ...(state === 'New York' ? ['', NY_PROXY] : []),
    '',
    'At the meeting, any owner can stand up and read one of these. Another owner says "second" after a motion:',
    ...say.map((x, i) => `${i + 1}. ${x}`),
    '',
    'Please stay polite, and stay until the votes are counted and read out.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
