/* 董事会向全体业主征求意见（2026-12-23，r/HOA 1tpfq43：德州 60 户，围墙按地契归各户，董事会想改章程前先摸清业主愿意怎么分担）。
我们在中间跑完：董事列出几个方案和每户费用 → 自己先看一遍再发 → 每户一条链接选一个、可留言 → 中途和最后一天提醒没回的 → 到期按户计票给董事会 → 董事会点一下发给全体。
规矩：
 1) 董事点“发出”之前，不联系任何业主。
 2) 从头到尾写明这是征询不是表决：不改章程、不改谁付钱。真要改，走业主表决（/amendment）或摊派。
 3) 永远带一个“都不选”：董事列的方案不一定全，逼着选一个得到的不是真意见。
 4) 一户一份，后答的盖掉先答的。没回的户单列，不算任何一边。董事替人记的，不能盖掉业主自己答的。
 5) 谁选了什么、写了什么，只给董事会看；邻居只看得到总数，而且要等结束，免得跟风。这一条在业主答之前就告诉他。
 6) 回邮件不算回答：转给董事，并告诉他去自己的页面选。
 7) 每月会费（2026-12-23，r/fuckHOA 6m1qph：老住户怕涨会费，小区越来越烂，想修的人单打独斗推不动）：jimmy 说关键是把群体的意志统一成规矩，由不得谁吝啬不吝啬。
    所以任何业主都能发起，不必等董事会：列两三档，写清每档修什么、不修什么，每户选一个，取过半数撑得起的那一档（duesPick）；
    再由董事接着走本州法定的那一步（special-assessment 那套通知、会议、计票，规则在 dues-rules.mjs），定下来才对每户有效。
    业主发起的，信里照实说是哪位业主在问，不冒充董事会；他和页面上的董事看得到每户选了什么，也先告诉大家。
    会费案子多一行 owner_dues，s.dues 就是它；没有的就是普通征询。
 8) 普通征询也可以由业主发起（2026-12-23，r/fuckHOA 1uy40cr：每户要摊 18500 美元，业主想一起选一次交清还是协会贷款分月还，可只有董事会能发）：
    同样写他的名字、不冒充董事会，再由他把董事拉进来看结果；董事会不理，就用业主召集会议那条路。发起人也记在 owner_dues 那一行，只有 by 和 name，没有 now，s.asker 就是它。
 9) 选项可以放图、可以让一户选多个（2026-12-23，r/HOA 128j19y：外墙配色要选一套，光用文字说不清颜色；问“哪几套能接受”比逼着选一个更容易看出大家都过得去的那套）：
    图只在页面上看，邮件里不带附件；选多个时结果说“多少户接受这一套”，一户对一个选项最多算一次，“都不选”不能和别的一起选。会费那一种不能选多个。
10) 没有业主名单也能发到每一户（2026-12-23，r/HOA 15xszmo：500 多户要投票，材料只在一个人手里）：业主发起时名单上只有自己家也行，发出后给他一条可以转给邻居的链接，
    邻居自己填门牌和邮箱，我们把他那一户的链接发到那个邮箱，从邮箱进来才能答，所以替别人填邮箱答不了。已经在名单上的户不能再从这条链接加，免得有人冒名改答案。
    这样来的户数不是全小区，结果里要写明（asker.link）。
11) 怕的人先匿名，凑够再合成一份（2026-12-24）：业主发起的普通征询，每户可以写自家发生过什么，并让名字门牌先不跟着这段话，
    满 HOLD 户写了才对页面上的人显示。“这户答过了”藏不住（户少时能排除出来），所以只承诺名字不和内容放在一起。
    满 HOLD 户后发起人可以把这些话合成一封给董事会的联名信（group-action），信里不带门牌和名字，签不签各人自己定。查账信发给了谁也记着（asker.board），结束时请董事进来那一格先填好。
不引任何州法：征询没有法律效力，也不需要达到哪一条的门槛。
网页那边在 lib/fretgone/owner-survey；这里是信、收信和时钟。 */
import { costText, countHomes, DUES_NOT_YET, duesPick, end, homesOf, NONE, NOT_A_VOTE, pickLine, resultLine, resultLines, t, tierCost, usd } from './owner-survey-count.mjs';
import { personKey } from './violation-link.mjs';
import { noteEvent } from './note-event.mjs';

const TAG = /\[FG-OS-([a-z0-9]{10})\]/i;
export const surveyReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const surveyTag = (ref) => `[FG-OS-${ref}]`;
const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const surveyUrl = (id) => `${base()}/owner-survey/${personKey(id, 'survey')}`;

/** 可以转给邻居的那条链接：用发起人的编号，但签名种类不同，打不开他自己的页面。 */
export const joinUrl = (starterId) => `${base()}/owner-survey/join/${personKey(starterId, 'survey-join')}`;

const the = (x) => t(x).replace(/^the /i, 'the ');
const short = (x) => t(x).replace(/\s+/g, ' ').slice(0, 90);
const hello = (p) => (t(p.name) ? `Hello ${t(p.name)},` : 'Hello,');
const letter = (s, id, subject, lines) => ({ subject: `${subject} ${surveyTag(s.ref)}`, body: [...lines, '', surveyUrl(id)].join('\n') });
/** 谁在问：业主也可以发起，那就写他的名字，不冒充董事会。 */
const asker = (s) => s.dues ?? s.asker;
export const byOwner = (s) => asker(s)?.by === 'owner';
export const whoAsks = (s) => (byOwner(s) ? t(asker(s).name) : 'the board');
const Asker = (s) => (byOwner(s) ? `${whoAsks(s)}, an owner in ${the(s.hoa_name)},` : `The board of ${the(s.hoa_name)}`);
/** 靠链接一家传一家的，不能说“问了每一户”。 */
export const byLink = (s) => Boolean(!s.dues && s.asker?.link);
export const LINK_NOTE = 'Homes added themselves through a link neighbors passed on, so this counts the homes it reached, not every home in the association.';
const put = (s) => (byLink(s) ? `put this question to as many homes in ${the(s.hoa_name)} as neighbors could reach` : `asked every home in ${the(s.hoa_name)} this question`);
const Who = (s) => (byOwner(s) ? whoAsks(s) : 'The board');
export const HOLD = 3;
export const canHold = (s) => byOwner(s) && !s.dues;
export const wrote = (answers) => answers.filter((a) => t(a.comment)).length;
const HOLD_NOTE = `You can keep your name off what you write until ${HOLD} homes have written.`;
export const seenBy = (s) => (byOwner(s) ? `${whoAsks(s)} and the directors who join this page see your answer and your comment. Other neighbors only ever see the totals.${canHold(s) ? ` ${HOLD_NOTE}` : ''}` : PRIVATE);
const notYet = (s) => (s.dues ? DUES_NOT_YET : NOT_A_VOTE);
/** 可以选多个，也记在 owner_dues 那一行（many）；会费案子没有。 */
export const manyOf = (s) => Boolean(!s.dues && s.asker?.many);
export const countOf = (s, homes, answers) => countHomes(s.options, homes, answers, manyOf(s));
/** 有 now 的是会费案子；没有的只记着是哪位业主发起的、能不能选多个。董事发起又只选一个的没有这一行。 */
export const withDues = async (db, s) => {
  if (!s) return s;
  const data = (await db`select data from fretgone.owner_dues where ref=${s.ref}`)[0]?.data ?? null;
  s.dues = data?.now ? data : null;
  s.asker = data && !data.now ? data : null;
  return s;
};
const choices = (s, homes, home) => [...s.options.map((o, i) => { if (s.dues) return `${i + 1}. ${end(tierCost(o.cost, s.dues.weights, home))} ${o.text}`; const cost = costText(o, homes); return `${i + 1}. ${end(o.text)}${cost ? ` ${end(cost)}` : ''}`; }), `Or: ${NONE.toLowerCase()}.`, ...(s.options.some((o) => o.pic) ? ['', 'There are pictures on your page.'] : [])];
const PRIVATE = 'The board sees your answer and your comment. Your neighbors only ever see the totals.';

// ---- 信 ----
export const surveyStartMail = (s, p) => letter(s, p.id, 'Read your survey, then send it to the owners', [
  'Your survey is ready. No owner has been contacted yet.', '', 'Open your page, check the wording, and send it. Our AI assistant then reminds the homes that have not answered, counts one answer per home, and sends you the result.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);

/** 董事在自己页面上看到的预览也是这一封。 */
export const inviteMail = (s, p, starter, homes) => letter(s, p.id, `Your opinion, please: ${short(s.question)}`, [
  hello(p), '', s.dues ? `${Asker(s)} is asking every home to settle the monthly dues together.${s.dues.now ? ` They are ${usd(s.dues.now)} a month today.` : ''}` : byOwner(s) ? `${Asker(s)} is asking every home what it prefers, so the board can see where owners stand.` : `The board of ${the(s.hoa_name)} wants to hear from every home before it decides.`, '', end(s.question),
  ...(t(s.background) ? ['', t(s.background)] : []), ...(s.asker?.files?.length ? ['', s.asker.files.length === 1 ? 'You can open the file itself on your page.' : `You can open the ${s.asker.files.length} files themselves on your page.`] : []), '', manyOf(s) ? 'The choices (pick every one your home would accept):' : 'The choices:', ...choices(s, homes, p.home), '', ...(s.dues ? ['The amount more than half of the homes stand behind goes to the board. Once the board completes the step our state and documents require, every home pays it, until owners settle on another amount.', ''] : []),
  `Please choose on your page by ${s.close_text}. One answer counts per home, and you can change it until then.`, '', notYet(s), '', seenBy(s), '',
  ...(byOwner(s) ? [whoAsks(s)] : t(starter?.name) ? [`${t(starter.name)}, for the board`] : ['The board']), '', 'Your page (it is only for your home, so please do not forward it):']);

export const directorMail = (s, p, starter) => (byOwner(s) && !s.dues ? letter(s, p.id, `Your owners are answering: ${short(s.question)}`, [
  hello(p), '', `${whoAsks(s)}, an owner, ${put(s)}, and put you on the page as a director:`, '', end(s.question), '', `It closes ${s.close_text}. You will get the result then. Your page shows the answers as they come in:`]) : byOwner(s) ? letter(s, p.id, 'Your owners are settling the monthly dues', [
  hello(p), '', `${whoAsks(s)}, an owner, asked every home in ${the(s.hoa_name)} what the monthly dues should be, and put you on the page as a director.`, '', `It closes ${s.close_text}. You will get the result, and your page then has the step that makes the amount the rule in your state, ready to start. Your page shows the answers as they come in:`]) : letter(s, p.id, `Survey sent to all owners: ${short(s.question)}`, [
  hello(p), '', `${t(starter?.name) || 'A director'} sent the owners this question for the board of ${the(s.hoa_name)}:`, '', end(s.question), '', `It closes ${s.close_text}. You will get the result then. Your page shows the answers as they come in:`]));

export const surveyRemindMail = (s, p, last) => letter(s, p.id, `${last ? 'Last day' : 'Still time'} to give your opinion: ${short(s.question)}`, [
  hello(p), '', s.dues ? `Your home has not picked an amount yet. ${Asker(s)} asked, and the answer counts for what every home pays.` : `${Asker(s)} has no answer from your home yet.`, '', end(s.question), '', `The survey closes ${s.close_text}. Choose on your page:`]);

export const surveyResultMail = (s, p, count) => letter(s, p.id, `The owners have answered: ${short(s.question)}`, [
  ...(s.dues ? [hello(p), '', pickLine(duesPick(s.options, count)), '', ...resultLines(count), '', byOwner(s) && p.starter
    ? 'Next, bring it to the board: enter a director’s email on your page, and they get the result with the next step ready.'
    : 'Next, a director starts the step that makes it the rule in your state. It is ready on your page.', '', 'Your page:'] : [hello(p), '', resultLine(count), '', ...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : []), '', 'This is what owners prefer. It is not a vote. If the choice changes your governing documents or charges owners, it still needs whatever vote your documents and state law require.', '',
  ...(byOwner(s) && p.starter ? ['Next, bring it to the board. Any director you add by email on your page gets this result and the comments.', ''] : []),
  'Your page has every answer and comment, a copy to print for the meeting, and a button to send the totals to all owners:'])]);

export const sharedMail = (s, p, count) => letter(s, p.id, `What owners said: ${short(s.question)}`, [
  hello(p), '', `${Asker(s)} asked ${byLink(s) ? 'as many homes as neighbors could reach' : 'every home'}: ${end(s.question)}`, '', ...(s.dues ? [pickLine(duesPick(s.options, count)), ''] : []), ...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : []), ...(t(s.share_note) ? ['', `From ${whoAsks(s)}:`, t(s.share_note)] : []), '', notYet(s), '', 'Your page:']);

export const withdrawnMail = (s, p) => letter(s, p.id, `Survey withdrawn: ${short(s.question)}`, [hello(p), '', `${Asker(s)} has withdrawn this survey. There is nothing more for you to do.`]);

/** 转给邻居的那段话：页面上可以复制，也寄给发起人一份好直接转发。里面不能有他自己的链接。 */
export const passOnText = (s, starter) => ['Hello neighbors,', '', `I am asking every home in ${the(s.hoa_name)} one question, so the board can see where owners stand:`, '', end(s.question), '',
  `${t(s.background) ? 'What I have found out so far and the choices are' : 'The choices are'} on this page. Add your home and you get your own page by email to answer on, by ${s.close_text}:`, joinUrl(starter.id), ...(canHold(s) ? ['', `If something has happened at your home, you can write it there. ${HOLD_NOTE}`] : []), '', whoAsks(s)].join('\n');
/** 不用 letter()：那会在末尾附上他自己的链接，一转发就等于把控制权交出去。 */
export const passOnMail = (s, starter, again = null) => ({ subject: `Pass this on to your neighbors: ${short(s.question)} ${surveyTag(s.ref)}`, body: [
  ...(again ? [`${again.in} of the ${again.of} ${again.of === 1 ? 'home' : 'homes'} on the page have answered. Pass the note on again to reach more.`] : ['Your question is open. Homes that are not on your list can add themselves.']), '',
  'Send the note below any way you reach neighbors: email, the owners’ group, or paper at the door. Copy only the note.', '', '---', passOnText(s, starter), '---'].join('\n') });

// ---- 排队寄信 ----
/** 同一个事务里排好队，寄信另做：六十户一封封寄要半分钟，网页不等它。 */
export async function queueMail(db, ref, list) {
  for (const { p, m } of list) if (p.email) await db`insert into fretgone.owner_survey_mail (ref, person_id, email, subject, body) values (${ref}, ${p.id}, ${p.email}, ${m.subject}, ${m.body})`;
}
/** 先抢到再寄，不会寄两遍；网页和时钟都调它。 @param {{ db: any, send: any, ref?: string | null, until?: number }} o */
export async function sendSurveyMail({ db, send, ref = null, until = Infinity }) {
  while (Date.now() < until) {
    const [q] = await db`update fretgone.owner_survey_mail set status='sending', at=now() where id = (
      select id from fretgone.owner_survey_mail where status='queued' and (${ref}::text is null or ref=${ref}) order by id limit 1 for update skip locked) returning id, email, subject, body`;
    if (!q) return;
    let status = 'sent';
    // 不知道对方服务器收没收的，不重发，页面上告诉董事去问一声。
    try { const r = await send(q.email, { subject: q.subject, body: q.body }); if (r === 'failed' || r === 'unsure') status = r; } catch { status = 'unsure'; }
    await db`update fretgone.owner_survey_mail set status=${status}, at=now() where id=${q.id}`;
  }
}

const peopleOf = (db, ref) => db`select id, role, name, email, unit, home, starter from fretgone.owner_survey_person where ref=${ref} and active order by created_at, id`;
export const answersOf = (db, ref) => db`select home, choice, comment, person_id, by_board, held, at, (select coalesce(array_agg(x.choice order by x.choice), '{}') from fretgone.owner_survey_also x where x.ref=a.ref and x.home=a.home) as also from fretgone.owner_survey_answer a where a.ref=${ref}`;

/** 结束：改状态和排结果信在同一个事务里，只会成一次。 */
export async function closeSurvey({ db, ref }) {
  return db.begin(async (tx) => {
    const [s] = await tx`update fretgone.owner_survey set stage='closed', closed_at=now() where ref=${ref} and stage='open' returning *`;
    if (!s) return false;
    await withDues(tx, s);
    // 还没寄出的邀请和提醒作废：收到时已经答不了了。
    await tx`delete from fretgone.owner_survey_mail where ref=${ref} and status='queued'`;
    const people = await peopleOf(tx, ref);
    const count = countOf(s, homesOf(people), await answersOf(tx, ref));
    await queueMail(tx, ref, people.filter((p) => p.role === 'board').map((p) => ({ p, m: surveyResultMail(s, p, count) })));
    return true;
  });
}

/** 每 10 分钟：寄排队的信、到期结束、中途和最后一天各提醒一次没回的户。 */
export async function surveyClock({ db, send, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => Promise<unknown>) | undefined} */ (undefined) }) {
  await db`update fretgone.owner_survey_mail set status='unsure' where status='sending' and at < now() - interval '1 hour'`;
  const rows = await db`select * from fretgone.owner_survey where (stage in ('draft', 'open') or (stage='closed' and (shared_at is null or (closed_at > now() - interval '1 day' and not ('event' = any(marks)))))) and created_at > now() - interval '150 days'`;
  for (const s of rows) {
    try { await tick(s); } catch (e) { console.error('Owner survey clock failed:', s.ref, e.message); }
  }
  await sendSurveyMail({ db, send, until: Date.now() + 120_000 });

  /** 打记号和排信同一个事务：要么都成，要么下次再来。 */
  async function once(ref, mark, list) {
    await db.begin(async (tx) => {
      const [first] = await tx`update fretgone.owner_survey set marks=array_append(marks, ${mark}) where ref=${ref} and not (${mark} = any(marks)) returning ref`;
      if (first) await queueMail(tx, ref, list);
    });
  }
  /** 收齐（名单上每户都答了）或结束：记一条事情发生了（case_event），连到发起它的那段网页对话。一份征询只记一次。靠链接一家传一家的没有“收齐”，只认结束。 */
  async function finished(s) {
    if (s.stage === 'draft' || s.marks?.includes('event')) return;
    const homes = homesOf(await peopleOf(db, s.ref));
    const answers = await answersOf(db, s.ref);
    const got = new Set(answers.map((a) => a.home));
    if (s.stage === 'open' && (byLink(s) || !homes.length || !homes.every((h) => got.has(h.home)))) return;
    const [first] = await db`update fretgone.owner_survey set marks=array_append(marks, ${'event'}) where ref=${s.ref} and not (${'event'} = any(marks)) returning ref`;
    if (!first) return;
    const [tap] = await db`select vid from fretgone.funnel_event where flow='survey_ref' and ref=${s.ref} and vid is not null order by id limit 1`.catch(() => []);
    const count = countOf(s, homes, answers);
    await noteEvent(db, 'survey_done', `OS:${s.ref}`, { closed: s.stage === 'closed', question: s.question, answered: count.answered, homes: count.homes, result: resultLines(count) }, tap ? `web:${tap.vid}` : null);
    if (!tap) return;
    // 和到期、对方回信同一张待办表（lib/fretgone/brain/due-step.ts；这里是收信程序，引不了那边的 queueDue）：叫网站让 AI 在原对话里走一步。
    // 给它的只有问题、选项和计票，不带任何人的链接、名字和留言。letter 只在原对话里没有它写的信时用。
    const asked = [s.question, ...s.options.map((o, i) => `${i + 1}. ${o.text}`)].join('\n');
    const tally = [...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : [])].join('\n');
    const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${`web:${tap.vid}`}, 'waiting', ${JSON.stringify({ case: `OS:${s.ref}`, letter: asked, answers: tally })}) returning id::int as id`.catch((e) => { console.error('Survey step not noted:', s.ref, e.message); return []; });
    if (made && step) void step({ vid: tap.vid, id: made.id }).catch((e) => console.error('Survey step not run:', s.ref, e.message));
  }
  async function tick(s) {
    await withDues(db, s);
    await finished(s).catch((e) => console.error('Owner survey event failed:', s.ref, e.message));
    const hours = (d) => (new Date(d).getTime() - now.getTime()) / 36e5;
    const people = await peopleOf(db, s.ref);
    const board = people.filter((p) => p.role === 'board');
    if (s.stage === 'draft') {
      if (hours(s.created_at) < -24 && hours(s.close_at) > 48) await once(s.ref, 'draft', board.filter((p) => p.starter).map((p) => ({ p, m: letter(s, p.id, 'Your survey has not gone out yet', ['No owner has been contacted. Open your page, check it, and send it:']) })));
      return;
    }
    if (s.stage === 'closed') {
      if (hours(s.closed_at) < -72) await once(s.ref, 'share', board.filter((p) => p.starter).map((p) => ({ p, m: letter(s, p.id, 'Tell the owners what you heard', [...(byOwner(s) && !s.dues && !board.some((x) => !x.starter) ? ['The board does not have the result yet. Add a director’s email on your page and they get it with the comments.', ''] : []), 'Owners took the time to answer and have not seen the result. One button on your page sends them the totals, with a line from you about what happens next:']) })));
      return;
    }
    if (hours(s.close_at) <= 0) { await closeSurvey({ db, ref: s.ref }); return; }
    const total = (new Date(s.close_at).getTime() - new Date(s.sent_at).getTime()) / 36e5;
    const last = hours(s.close_at) <= 26;
    // 中途那次放在一半的时候；刚延期或刚发出不到两天的不催。
    if (!last && (hours(s.close_at) > total / 2 || hours(s.sent_at) > -48)) return;
    if (last && hours(s.sent_at) > -20) return;
    const got = new Set((await answersOf(db, s.ref)).map((a) => a.home));
    const homes = homesOf(people);
    const quiet = homes.filter((h) => !got.has(h.home));
    const list = quiet.flatMap((h) => h.people).map((p) => ({ p, m: surveyRemindMail(s, p, last) }));
    if (!last && quiet.length) for (const p of board.filter((x) => x.starter)) list.push({ p, m: letter(s, p.id, `${got.size} of ${homes.length} homes have answered`, ['No answer yet from:', '', ...quiet.slice(0, 80).map((h) => `- ${h.unit}${h.people.some((x) => x.email) ? '' : ' (no email on your list)'}`), '', 'We reminded those with an email. If someone tells you their choice in person, enter it on your page:']) });
    // 靠链接一家传一家的：中途请他再传一次，不然停在头几户。
    if (!last && byLink(s)) for (const p of board.filter((x) => x.starter)) list.push({ p, m: passOnMail(s, p, { in: got.size, of: homes.length }) });
    await once(s.ref, last ? `last:${new Date(s.close_at).toISOString()}` : 'half', list);
  }
}

// ---- 收信 ----
const own = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 5000);
};
/** 业主回邮件：转给董事，带上他的邮箱好直接回；还没答的告诉他去页面选（每人只告诉一次，免得和自动回复来回）。 */
export async function handleSurveyMail({ db, send, subject, body, sender, mailbox }) {
  const ref = surveyReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [s] = await db`select * from fretgone.owner_survey where ref=${ref}`;
  const text = own(body);
  if (!s || s.stage === 'draft' || !text) return null;
  await withDues(db, s);
  const people = await peopleOf(db, ref);
  const mine = people.filter((p) => p.email?.toLowerCase() === from);
  const me = mine.find((p) => p.role === 'owner') ?? mine[0];
  const label = me ? `${t(me.name) || from}${me.unit ? `, ${me.unit},` : ''}` : `Someone at ${from}, who is not on your list of owners,`;
  for (const p of people.filter((x) => x.role === 'board' && x.email && x.email.toLowerCase() !== from)) await send(p.email, letter(s, p.id, 'A reply to your survey', [`${label} wrote:`, '', text, '', `To answer, write to ${from}. An email is not counted as an answer to the survey. Your page:`])).catch(() => {});
  if (me?.role === 'owner' && s.stage === 'open') {
    const answered = (await answersOf(db, ref)).some((a) => a.home === me.home);
    const first = !answered && (await db`update fretgone.owner_survey set marks=array_append(marks, ${`mail:${me.id}`}) where ref=${ref} and not (${`mail:${me.id}`} = any(marks)) returning ref`).length > 0;
    if (first) await send(from, letter(s, me.id, 'One more step to count your answer', [`${Who(s)} has your message. To count your home’s answer, choose on your page:`])).catch(() => {});
  }
  return me ? me.role : 'stranger';
}
