/* 董事会向全体业主征求意见（2026-12-23，r/HOA 1tpfq43：德州 60 户，围墙按地契归各户，董事会想改章程前先摸清业主愿意怎么分担）。
我们在中间跑完：董事列出几个方案和每户费用 → 自己先看一遍再发 → 每户一条链接选一个、可留言 → 中途和最后一天提醒没回的 → 到期按户计票给董事会 → 董事会点一下发给全体。
规矩：
 1) 董事点“发出”之前，不联系任何业主。
 2) 从头到尾写明这是征询不是表决：不改章程、不改谁付钱。真要改，走业主表决（/amendment）或摊派。
 3) 永远带一个“都不选”：董事列的方案不一定全，逼着选一个得到的不是真意见。
 4) 一户一份，后答的盖掉先答的。没回的户单列，不算任何一边。董事替人记的，不能盖掉业主自己答的。
 5) 谁选了什么、写了什么，只给董事会看；邻居只看得到总数，而且要等结束，免得跟风。这一条在业主答之前就告诉他。
 6) 回邮件就算回答（2026-12-26 改，jimmy：有时候我们就是一个邮箱和短信，别逼人开页面）。原来是回邮件不算、叫他去页面选。
    只认名单上业主那个邮箱、发件地址核验过的信；认法在 owner-survey-reply.mjs，只用代码。记下回他一句记成了哪个；认不准不猜，回信列出编号问一次（每人一次），同时照旧转给董事。
    自动回复不算。和网页同一套规矩：一户一份、后答盖先答、董事替记的盖不掉本人的、截止后不收。
    发起人对草稿回 YES / 是 / 发出 就是按了“发出”，回 STOP / 不发 撤掉草稿；要改字仍进页面。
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
12) 不只会“选一个”（2026-12-27，jimmy：把一页页功能融成一只手，AI 自己拿起来用）：还能请人签名、请人写一段话；不只问每一户，也能只问点名的几个人；签名的能设够几户。
    签名要他自己写全名，别人不能替他记；签名和名字会给收到这份请求的人看，签之前就告诉他。够数了不等截止，当场告诉发起它的那段对话，AI 接着走下一步。
    写一段话的，只有发起人和他请进来的人看得到。
13) 只通知、不用回（read，2026-12-27，接替 /every-home 那页）：每户收到整张说明和自己的链接，不催任何人，不叫 AI 接着走。
    只数几户打开过自己那页（页面里的脚本记，邮件扫描器点链接不算），不告诉发起人是哪几户。回信原样转给发起人。
    发起人页面上有一份不带链接的原文，可以打印塞门，或从自己的邮箱发。
不引任何州法：征询没有法律效力，也不需要达到哪一条的门槛。
网页那边在 lib/fretgone/owner-survey；这里是信、收信和时钟。 */
import { tellStarter } from './starter-talk.mjs';
import { HOW, isEnough, kindOf, statementOf, costText, countHomes, DUES_NOT_YET, duesPick, end, homesOf, NONE, NOT_A_VOTE, OPEN_NOTE, pickLine, resultLine, resultLines, t, tierCost, usd } from './owner-survey-count.mjs';
import { personKey } from './violation-link.mjs';
import { noteEvent } from './note-event.mjs';
import { readSign, readWords, readChoice, readGoAhead } from './owner-survey-reply.mjs';
import { isAutoReply } from './reply-steps.mjs';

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
export const canHold = (s) => byOwner(s) && !s.dues && !kindOf(s).how && !kindOf(s).named;
export const wrote = (answers) => answers.filter((a) => t(a.comment)).length;
const HOLD_NOTE = `You can keep your name off what you write until ${HOLD} homes have written.`;
export const seenBy = (s) => (kindOf(s).how ? gatherSeen(s) : byOwner(s) ? `${whoAsks(s)} and the directors who join this page see your answer and your comment. Other neighbors only ever see the totals.${canHold(s) ? ` ${HOLD_NOTE}` : ''}` : PRIVATE);
export const notYet = (s) => (s.dues ? DUES_NOT_YET : kindOf(s).how === 'sign' ? 'This is a request people sign, not a ballot. Your signature counts for this request only.' : kindOf(s).how === 'write' || isNotice(s) ? '' : NOT_A_VOTE);
const gatherSeen = (s) => `${gatherSaw(s)}${statementOf(s) ? ` ${byOwner(s) ? whoAsks(s) : 'The board'} may attach your statement, with your name, to papers filed with a court or an agency.` : ''}`;
const gatherSaw = (s) => { const who = byOwner(s) ? whoAsks(s) : 'The board'; if (isNotice(s)) return `${who} can see how many ${everyone(s)} opened this page, not which ones.`; return kindOf(s).how === 'sign' ? `If you sign, your name${kindOf(s).named ? ' goes' : ' and home go'} with the request to the people it is sent to.` : `${who} and anyone ${byOwner(s) ? who : 'the board'} adds to this page see your answer. The others who were asked do not.`; };
/** 可以选多个，也记在 owner_dues 那一行（many）；会费案子没有。 */
export const manyOf = (s) => Boolean(!s.dues && s.asker?.many);
export const countOf = (s, homes, answers) => countHomes(s.options, homes, answers, manyOf(s), kindOf(s));
/** 有 now 的是会费案子；没有的只记着是哪位业主发起的、能不能选多个。董事发起又只选一个的没有这一行。 */
export const withDues = async (db, s) => {
  if (!s) return s;
  const data = (await db`select data from fretgone.owner_dues where ref=${s.ref}`)[0]?.data ?? null;
  s.dues = data?.now ? data : null;
  s.asker = data && !data.now ? data : null;
  return s;
};
const choices = (s, homes, home) => [...s.options.map((o, i) => { if (s.dues) return `${i + 1}. ${end(tierCost(o.cost, s.dues.weights, home))} ${o.text}`; const cost = costText(o, homes); return `${i + 1}. ${end(o.text)}${cost ? ` ${end(cost)}` : ''}`; }), `0. ${NONE}.`, ...(s.options.some((o) => o.pic) ? ['', 'There are pictures on your page. Open the link below to see them before you answer.'] : [])];
const PRIVATE = 'The board sees your answer and your comment. Your neighbors only ever see the totals.';

// ---- 信 ----
// 签名、写一段话那两种的信。选一个的还是下面原来那几封。
/** 只通知、不用回的那种。 */
export const isNotice = (s) => kindOf(s).how === 'read';
const noun = (s) => (isNotice(s) ? 'notice' : kindOf(s).how ? 'request' : 'survey');
const Noun = (s) => noun(s).replace(/^./, (c) => c.toUpperCase());
const CORRECT = 'If anything here is wrong, or you saw it differently, please tell me and I will correct it.';
const noticeInvite = (s, p, starter) => letter(s, p.id, short(s.question), [
  hello(p), '', `${Asker(s)} sends this to ${kindOf(s).named ? 'you' : 'every home'}. There is nothing you need to answer.`, '', ...gatherText(s), '',
  'If anything here is wrong, or you saw it differently, reply to this email and it will be passed on.', '',
  byOwner(s) ? whoAsks(s) : t(starter?.name) ? `${t(starter.name)}, for the board` : 'The board', '', seenBy(s), '', 'Your page (it is only for you, so please do not forward it):']);
const everyone = (s) => (kindOf(s).named ? 'people' : 'homes');
const STATEMENT_HOW = 'This is a witness statement. Write only what you saw or heard yourself, with dates and times, in your own words. Then print it, sign it as the page shows, and hand the signed paper to the person who asked.';
const howTo = (s, p) => {
  const sign = kindOf(s).how === 'sign';
  if (!p.email) return [`Please ${sign ? 'sign' : 'answer'} on your page by ${s.close_text}.`];
  if (statementOf(s)) return [`${STATEMENT_HOW} Do it on your page by ${s.close_text}, not by email.`];
  return [sign ? `To sign, reply to this email with the words I SIGN and your full name, for example: I sign, Maria Lopez. You can also sign on your page. If you do not want to sign, reply NO. The last day is ${s.close_text}.`
    : `To answer, just reply to this email in your own words, or write on your page. The last day is ${s.close_text}.`];
};
const oneEach = (s) => `One ${kindOf(s).how === 'sign' ? 'signature' : 'answer'} counts per ${kindOf(s).named ? 'person' : 'home'}, and you can change it until then.`;
const gatherText = (s) => [end(s.question), ...(t(s.background) ? ['', t(s.background)] : [])];
const gatherInvite = (s, p, starter) => isNotice(s) ? noticeInvite(s, p, starter) : letter(s, p.id, `${kindOf(s).how === 'sign' ? 'Please read and sign' : 'A question for you'}: ${short(s.question)}`, [
  hello(p), '', `${Asker(s)} ${kindOf(s).how === 'sign' ? 'asks' : 'has a question for'} ${kindOf(s).named ? 'you' : 'every home'}${kindOf(s).how === 'sign' ? ' to sign this' : ''}:`, '', ...gatherText(s), '',
  ...howTo(s, p), oneEach(s), ...(notYet(s) ? ['', notYet(s)] : []), '', seenBy(s), '',
  byOwner(s) ? whoAsks(s) : t(starter?.name) ? `${t(starter.name)}, for the board` : 'The board', '', 'Your page (it is only for you, so please do not forward it):']);
const noticeStart = (s, p, homes, unreached) => letter(s, p.id, 'Read your note, then send it', [
  'Your note is ready. Nobody has been contacted yet.', '', ...gatherText(s), '',
  ...(homes.length ? [`It goes to ${homes.length} ${homes.length === 1 ? (kindOf(s).named ? 'person' : 'home') : everyone(s)}. Nobody is asked to answer or reminded.${unreached ? ` ${unreached} of them ${unreached === 1 ? 'has' : 'have'} no email on your list: print the note for them from your page.` : ''}`] : []),
  `On ${s.close_text} we tell you how many opened their page. ${OPEN_NOTE}`, '',
  'To send it, reply to this email with the single word YES. To drop it, reply STOP. To change the words, or to print it yourself, open your page.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);
const gatherStart = (s, p, homes, unreached) => isNotice(s) ? noticeStart(s, p, homes, unreached) : letter(s, p.id, kindOf(s).how === 'sign' ? 'Read your request, then send it out to be signed' : 'Read your question, then send it', [
  `Your ${noun(s)} is ready. Nobody has been contacted yet.`, '', ...gatherText(s), '',
  kindOf(s).how === 'sign' ? `Each ${kindOf(s).named ? 'person' : 'home'} is asked to sign it.${kindOf(s).enough ? ` ${kindOf(s).enough} ${kindOf(s).enough === 1 ? 'signature is' : 'signatures are'} set as enough.` : ''}` : statementOf(s) ? `Each ${kindOf(s).named ? 'person' : 'home'} writes their own witness statement for ${statementOf(s)}: only what they saw or heard, in their own words, with their full name. Each prints and signs their own copy, and your page has every statement, one to a page.` : `Each ${kindOf(s).named ? 'person' : 'home'} answers in their own words.`,
  ...(homes.length ? [`It goes to ${homes.length} ${homes.length === 1 ? everyone(s).replace('people', 'person').replace('homes', 'home') : everyone(s)}.${unreached ? ` ${unreached} of them ${unreached === 1 ? 'has' : 'have'} no email on your list, so nothing is sent there.` : ''}`] : []),
  `The last day is ${s.close_text}.`, '',
  'To send it, reply to this email with the single word YES. To drop it, reply STOP. To change the words or the last day, open your page.', '',
  `Once it is out, our AI assistant reminds the ${everyone(s)} that have not answered, counts one answer each, and sends you the result.`, '',
  'If this was started in a chat on our website, the result also shows in that chat.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);
const gatherRemind = (s, p, last) => letter(s, p.id, `${last ? 'Last day' : 'Still time'} to ${kindOf(s).how === 'sign' ? 'sign' : 'answer'}: ${short(s.question)}`, [
  hello(p), '', `${Asker(s)} has no answer from ${kindOf(s).named ? 'you' : 'your home'} yet.`, '', ...gatherText(s), '', ...howTo(s, p), '', 'Your page:']);
const gatherResult = (s, p, count) => letter(s, p.id, `${kindOf(s).how === 'sign' ? 'The signatures' : isNotice(s) ? 'Who opened your note' : 'The answers'}: ${short(s.question)}`, [
  hello(p), '', ...resultLines(count), ...(byLink(s) ? ['', LINK_NOTE] : []), '', kindOf(s).how === 'sign' ? 'Your page has everyone who signed and a copy to print and send with the request:' : isNotice(s) ? 'Your page:' : 'Your page has every answer:']);
/** 发起人的确认信：要发的东西全写上，他不进页面也知道回 YES 是在答应什么。 */
export const surveyStartMail = (s, p, homes = [], unreached = 0) => kindOf(s).how ? gatherStart(s, p, homes, unreached) : letter(s, p.id, 'Read your survey, then send it to the owners', [
  'Your survey is ready. No owner has been contacted yet.', '', end(s.question), ...(t(s.background) ? ['', t(s.background)] : []), '',
  manyOf(s) ? 'The choices (a home may pick every one it would accept):' : 'The choices:', ...choices(s, homes.length || homes, p.home), '',
  ...(homes.length ? [`It goes to ${homes.length} ${homes.length === 1 ? 'home' : 'homes'}.${unreached ? ` ${unreached} of them ${unreached === 1 ? 'has' : 'have'} no email on your list, so nothing is sent there.` : ''}`] : []),
  `The last day to answer is ${s.close_text}.`, '',
  'To send it, reply to this email with the single word YES. To drop it, reply STOP. To change the question, the choices or the last day, open your page.', '',
  'Once it is out, our AI assistant reminds the homes that have not answered, counts one answer per home, and sends you the result.', '',
  'If this survey was started in a chat on our website, the result also shows in that chat.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);

/** 董事在自己页面上看到的预览也是这一封。 */
export const inviteMail = (s, p, starter, homes) => kindOf(s).how ? gatherInvite(s, p, starter) : letter(s, p.id, `Your opinion, please: ${short(s.question)}`, [
  hello(p), '', s.dues ? `${Asker(s)} is asking every home to settle the monthly dues together.${s.dues.now ? ` They are ${usd(s.dues.now)} a month today.` : ''}` : byOwner(s) ? `${Asker(s)} is asking every home what it prefers, so the board can see where owners stand.` : `The board of ${the(s.hoa_name)} wants to hear from every home before it decides.`, '', end(s.question),
  ...(t(s.background) ? ['', t(s.background)] : []), ...(s.asker?.files?.length ? ['', s.asker.files.length === 1 ? 'You can open the file itself on your page.' : `You can open the ${s.asker.files.length} files themselves on your page.`] : []), '', manyOf(s) ? 'The choices (pick every one your home would accept):' : 'The choices:', ...choices(s, homes, p.home), '', ...(s.dues ? ['The amount more than half of the homes stand behind goes to the board. Once the board completes the step our state and documents require, every home pays it, until owners settle on another amount.', ''] : []),
  ...(p.email ? [`To answer, just reply to this email with the number${manyOf(s) ? ' of every choice you would accept, for example 1, 3' : ''}. You can also choose on your page. The last day is ${s.close_text}.`] : [`Please choose on your page by ${s.close_text}.`]), 'One answer counts per home, and you can change it until then.', '', notYet(s), '', seenBy(s), '',
  ...(byOwner(s) ? [whoAsks(s)] : t(starter?.name) ? [`${t(starter.name)}, for the board`] : ['The board']), '', 'Your page (it is only for your home, so please do not forward it):']);

export const directorMail = (s, p, starter) => (isNotice(s) ? letter(s, p.id, `Out now: ${short(s.question)}`, [hello(p), '', `${t(starter?.name) || whoAsks(s)} sent this note out and put you on the page:`, '', ...gatherText(s), '', `On ${s.close_text} you get the number of ${everyone(s)} that opened it. Your page:`]) : kindOf(s).how ? letter(s, p.id, `Out now: ${short(s.question)}`, [hello(p), '', `${t(starter?.name) || whoAsks(s)} sent this out and put you on the page:`, '', ...gatherText(s), '', `It closes ${s.close_text}. You will get the result then. Your page shows the answers as they come in:`]) : byOwner(s) && !s.dues ? letter(s, p.id, `Your owners are answering: ${short(s.question)}`, [
  hello(p), '', `${whoAsks(s)}, an owner, ${put(s)}, and put you on the page as a director:`, '', end(s.question), '', `It closes ${s.close_text}. You will get the result then. Your page shows the answers as they come in:`]) : byOwner(s) ? letter(s, p.id, 'Your owners are settling the monthly dues', [
  hello(p), '', `${whoAsks(s)}, an owner, asked every home in ${the(s.hoa_name)} what the monthly dues should be, and put you on the page as a director.`, '', `It closes ${s.close_text}. You will get the result, and your page then has the step that makes the amount the rule in your state, ready to start. Your page shows the answers as they come in:`]) : letter(s, p.id, `Survey sent to all owners: ${short(s.question)}`, [
  hello(p), '', `${t(starter?.name) || 'A director'} sent the owners this question for the board of ${the(s.hoa_name)}:`, '', end(s.question), '', `It closes ${s.close_text}. You will get the result then. Your page shows the answers as they come in:`]));

export const surveyRemindMail = (s, p, last, homes = 0) => kindOf(s).how ? gatherRemind(s, p, last) : letter(s, p.id, `${last ? 'Last day' : 'Still time'} to give your opinion: ${short(s.question)}`, [
  hello(p), '', s.dues ? `Your home has not picked an amount yet. ${Asker(s)} asked, and the answer counts for what every home pays.` : `${Asker(s)} has no answer from your home yet.`, '', end(s.question), '', ...(p.email ? [manyOf(s) ? 'The choices (pick every one your home would accept):' : 'The choices:', ...choices(s, homes, p.home), '', `Reply to this email with the number, or choose on your page. The survey closes ${s.close_text}.`, '', 'Your page:'] : [`The survey closes ${s.close_text}. Choose on your page:`])]);

export const surveyResultMail = (s, p, count) => kindOf(s).how ? gatherResult(s, p, count) : letter(s, p.id, `The owners have answered: ${short(s.question)}`, [
  ...(s.dues ? [hello(p), '', pickLine(duesPick(s.options, count)), '', ...resultLines(count), '', byOwner(s) && p.starter
    ? 'Next, bring it to the board: enter a director’s email on your page, and they get the result with the next step ready.'
    : 'Next, a director starts the step that makes it the rule in your state. It is ready on your page.', '', 'Your page:'] : [hello(p), '', resultLine(count), '', ...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : []), '', 'This is what owners prefer. It is not a vote. If the choice changes your governing documents or charges owners, it still needs whatever vote your documents and state law require.', '',
  ...(byOwner(s) && p.starter ? ['Next, bring it to the board. Any director you add by email on your page gets this result and the comments.', ''] : []),
  'Your page has every answer and comment, a copy to print for the meeting, and a button to send the totals to all owners:'])]);

export const sharedMail = (s, p, count) => letter(s, p.id, `What owners said: ${short(s.question)}`, [
  hello(p), '', `${Asker(s)} asked ${byLink(s) ? 'as many homes as neighbors could reach' : 'every home'}: ${end(s.question)}`, '', ...(s.dues ? [pickLine(duesPick(s.options, count)), ''] : []), ...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : []), ...(t(s.share_note) ? ['', `From ${whoAsks(s)}:`, t(s.share_note)] : []), '', notYet(s), '', 'Your page:']);

export const withdrawnMail = (s, p) => letter(s, p.id, `${Noun(s)} withdrawn: ${short(s.question)}`, [hello(p), '', `${Asker(s)} has withdrawn this ${noun(s)}. There is nothing more for you to do.`]);

/** 转给邻居的那段话：页面上可以复制，也寄给发起人一份好直接转发。里面不能有他自己的链接。 */
export const passOnText = (s, starter) => isNotice(s) ? ['Dear neighbors,', '', ...gatherText(s), '', CORRECT, '', whoAsks(s)].join('\n') : ['Hello neighbors,', '', kindOf(s).how === 'sign' ? `I am asking every home in ${the(s.hoa_name)} to read and sign this:` : `I am asking every home in ${the(s.hoa_name)} one question, so the board can see where owners stand:`, '', end(s.question), '',
  `${kindOf(s).how ? 'The full text is' : t(s.background) ? 'What I have found out so far and the choices are' : 'The choices are'} on this page. Add your home and you get your own page by email to ${kindOf(s).how === 'sign' ? 'sign' : 'answer'} on, by ${s.close_text}:`, joinUrl(starter.id), ...(canHold(s) ? ['', `If something has happened at your home, you can write it there. ${HOLD_NOTE}`] : []), '', whoAsks(s)].join('\n');
/** 不用 letter()：那会在末尾附上他自己的链接，一转发就等于把控制权交出去。 */
export const passOnMail = (s, starter, again = null) => isNotice(s) ? { subject: `Print or pass on your note: ${short(s.question)} ${surveyTag(s.ref)}`, body: ['Your note is out. For any home we have no email for, print the copy below or send it from your own email.', '', '---', passOnText(s, starter), '---'].join('\n') } : ({ subject: `Pass this on to your neighbors: ${short(s.question)} ${surveyTag(s.ref)}`, body: [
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

/** 离最后一天不到两天就不发了。 */
export const tooClose = (s, now = Date.now()) => new Date(s.close_at).getTime() < now + 2 * 864e5;
/** “发出”：网页按钮和发起人回 YES 共用。调用的人包事务；草稿已经不是草稿就什么都不做、回 false。
 *  byStarter：是发起人本人点的或回的 YES（记成 starter_sent）。只有这样，结果出来那一步 AI 的话才寄到发起人邮箱（outbox.mjs）：
 *  别的董事也能点发出，那时发起人那个地址没人证明过是他的。 */
export async function openSurvey(db, s, people, byStarter = false) {
  const [now] = await db`update fretgone.owner_survey set stage='open', sent_at=now() where ref=${s.ref} and stage='draft' returning *`;
  if (!now) return false;
  if (byStarter) await db`update fretgone.owner_survey set marks=array_append(marks, ${'starter_sent'}) where ref=${s.ref} and not (${'starter_sent'} = any(marks))`;
  const opened = { ...now, dues: s.dues, asker: s.asker };
  const starter = people.find((p) => p.starter);
  const homes = homesOf(people);
  await queueMail(db, s.ref, [
    ...people.filter((p) => p.role === 'owner').map((p) => ({ p, m: inviteMail(opened, p, starter, homes.length) })),
    ...people.filter((p) => p.role === 'board' && !p.starter).map((p) => ({ p, m: directorMail(opened, p, starter) })),
    ...(starter && byLink(s) ? [{ p: starter, m: passOnMail(opened, starter) }] : []),
  ]);
  return true;
}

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
    // 只通知的没有要接着走的下一步。
    if (s.stage === 'draft' || isNotice(s) || s.marks?.includes('event')) return;
    const homes = homesOf(await peopleOf(db, s.ref));
    const answers = await answersOf(db, s.ref);
    const got = new Set(answers.map((a) => a.home));
    // 签名够数了也算有结果：不等截止，AI 当场接着走下一步；页面照旧开着，还能接着签。
    const enough = isEnough(countOf(s, homes, answers));
    if (s.stage === 'open' && !enough && (byLink(s) || !homes.length || !homes.every((h) => got.has(h.home)))) return;
    const [first] = await db`update fretgone.owner_survey set marks=array_append(marks, ${'event'}) where ref=${s.ref} and not (${'event'} = any(marks)) returning ref`;
    if (!first) return;
    const [tap] = await db`select vid from fretgone.funnel_event where flow='survey_ref' and ref=${s.ref} and vid is not null order by id limit 1`.catch(() => []);
    const count = countOf(s, homes, answers);
    await noteEvent(db, 'survey_done', `OS:${s.ref}`, { closed: s.stage === 'closed', question: s.question, answered: count.answered, homes: count.homes, result: resultLines(count) }, tap ? `web:${tap.vid}` : null);
    if (!tap) return;
    // 和到期、对方回信同一张待办表（lib/fretgone/brain/due-step.ts；这里是收信程序，引不了那边的 queueDue）：叫网站让 AI 在原对话里走一步。
    // 给它的只有问题、选项和计票，不带任何人的链接、名字和留言。letter 只在原对话里没有它写的信时用。
    const { how } = kindOf(s);
    const asked = how ? [s.question, t(s.background)].filter(Boolean).join('\n\n') : [s.question, ...s.options.map((o, i) => `${i + 1}. ${o.text}`)].join('\n');
    // 签了名的、写了话的，本来就说好给发起人看，名字和原话一起带回去：下一封信要用。
    const each = how ? answers.filter((a) => a.choice === 1).map((a) => ({ unit: t(homes.find((h) => h.home === a.home)?.unit), said: t(a.comment) })) : [];
    const said = how === 'sign' && each.length ? ['', 'Signed by:', ...each.map((x) => (kindOf(s).named ? x.said : `${x.said}, ${x.unit}`))] : how === 'write' ? each.flatMap((x) => ['', `${x.unit} wrote:`, x.said]) : [];
    const tally = [...resultLines(count), ...(byLink(s) ? [LINK_NOTE] : []), ...said].join('\n').slice(0, 6000);
    const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${`web:${tap.vid}`}, 'waiting', ${JSON.stringify({ case: `OS:${s.ref}`, letter: asked, answers: tally, ...(how === 'write' ? { words: true } : {}) })}) returning id::int as id`.catch((e) => { console.error('Survey step not noted:', s.ref, e.message); return []; });
    if (made && step) void step({ vid: tap.vid, id: made.id }).catch((e) => console.error('Survey step not run:', s.ref, e.message));
  }
  async function tick(s) {
    await withDues(db, s);
    await finished(s).catch((e) => console.error('Owner survey event failed:', s.ref, e.message));
    const hours = (d) => (new Date(d).getTime() - now.getTime()) / 36e5;
    const people = await peopleOf(db, s.ref);
    const board = people.filter((p) => p.role === 'board');
    if (s.stage === 'draft') {
      if (hours(s.created_at) < -24 && hours(s.close_at) > 48) await once(s.ref, 'draft', board.filter((p) => p.starter).map((p) => ({ p, m: letter(s, p.id, `Your ${noun(s)} has not gone out yet`, ['Nobody has been contacted. Open your page, check it, and send it:']) })));
      return;
    }
    if (s.stage === 'closed') {
      if (hours(s.closed_at) < -72 && !kindOf(s).how && !kindOf(s).named) await once(s.ref, 'share', board.filter((p) => p.starter).map((p) => ({ p, m: letter(s, p.id, 'Tell the owners what you heard', [...(byOwner(s) && !s.dues && !board.some((x) => !x.starter) ? ['The board does not have the result yet. Add a director’s email on your page and they get it with the comments.', ''] : []), 'Owners took the time to answer and have not seen the result. One button on your page sends them the totals, with a line from you about what happens next:']) })));
      return;
    }
    if (hours(s.close_at) <= 0) { await closeSurvey({ db, ref: s.ref }); return; }
    // 只通知的：不催任何人。
    if (isNotice(s)) return;
    const total = (new Date(s.close_at).getTime() - new Date(s.sent_at).getTime()) / 36e5;
    const last = hours(s.close_at) <= 26;
    // 中途那次放在一半的时候；刚延期或刚发出不到两天的不催。
    if (!last && (hours(s.close_at) > total / 2 || hours(s.sent_at) > -48)) return;
    if (last && hours(s.sent_at) > -20) return;
    const got = new Set((await answersOf(db, s.ref)).map((a) => a.home));
    const homes = homesOf(people);
    const quiet = homes.filter((h) => !got.has(h.home));
    const list = quiet.flatMap((h) => h.people).map((p) => ({ p, m: surveyRemindMail(s, p, last, homes.length) }));
    if (!last && quiet.length) for (const p of board.filter((x) => x.starter)) list.push({ p, m: letter(s, p.id, `${got.size} of ${homes.length} ${everyone(s)} have answered`, ['No answer yet from:', '', ...quiet.slice(0, 80).map((h) => `- ${h.unit}${h.people.some((x) => x.email) ? '' : ' (no email on your list)'}`), '', 'We reminded those with an email. If someone tells you their choice in person, enter it on your page:']) });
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
const atomic = (db, fn) => (db.savepoint ? db.savepoint(fn) : db.begin(fn));
const isAuto = (subject, body) => isAutoReply(body) || /^\s*(re:\s*)?(automatic reply|auto(matic)?[- ]?(reply|response)|out of (the )?office|undeliver)/i.test(String(subject || ''));
/** 打一次记号；已经打过回 false。 */
const firstTime = async (db, ref, mark) => (await db`update fretgone.owner_survey set marks=array_append(marks, ${mark}) where ref=${ref} and not (${mark} = any(marks)) returning ref`).length > 0;
const picks = (s, list) => list.map((n) => (kindOf(s).how ? end(HOW[kindOf(s).how][n ? 'yes' : 'no']) : n ? `${n}. ${end(s.options[n - 1].text)}` : `0. ${NONE}.`));
const readAnswer = (s, body) => { const { how } = kindOf(s); if (statementOf(s)) return null; return how === 'sign' ? readSign(body) : how === 'write' ? readWords(body) : readChoice(body, s.options, manyOf(s)); };

/** 把回信认出的那一项记下来。截止了回 false。 */
async function recordReply(db, ref, me, picked, comment = '') {
  return atomic(db, async (tx) => {
    const [ok] = await tx`insert into fretgone.owner_survey_answer (ref, home, choice, comment, person_id)
      select ref, ${me.home}, ${picked[0]}, ${comment}, ${me.id} from fretgone.owner_survey where ref=${ref} and stage='open' and close_at > now()
      on conflict (ref, home) do update set choice=excluded.choice, comment=case when ${Boolean(comment)} then excluded.comment when owner_survey_answer.by_board then '' else owner_survey_answer.comment end, person_id=excluded.person_id, by_board=false, at=now() returning home`;
    if (!ok) return false;
    await tx`delete from fretgone.owner_survey_also where ref=${ref} and home=${me.home}`;
    for (const n of picked.slice(1)) await tx`insert into fretgone.owner_survey_also (ref, home, choice) values (${ref}, ${me.home}, ${n})`;
    await tx`insert into fretgone.funnel_event (flow, step, ref, detail) values ('owner_survey', 'answered', ${ref}, 'email')`;
    return true;
  });
}

/** 发起人对草稿的回信。 */
async function draftReply({ db, send, s, people, me, body, from, signed, now }) {
  const say = (subject, lines) => send(from, letter(s, me.id, subject, lines)).catch(() => {});
  const go = readGoAhead(body);
  if (!signed) return say(`Your ${noun(s)} has not gone out`, ['We could not confirm that this email came from you, so nothing has been sent. Open your page to send or drop it:']);
  if (go === 'stop') {
    const [off] = await db`update fretgone.owner_survey set stage='cancelled', closed_at=now() where ref=${s.ref} and stage='draft' returning ref`;
    if (off) await say(`${Noun(s)} dropped`, [`Done. The ${noun(s)} is dropped and nobody was contacted.`, '', 'Your page:']);
    return;
  }
  if (go === 'send') {
    if (tooClose(s, now.getTime())) return say(`Your ${noun(s)} has not gone out`, ['The last day is now too close, so it was not sent. Change the last day on your page, then reply YES again or send it there:']);
    const sent = await atomic(db, async (tx) => {
      if (!(await openSurvey(tx, s, people, me.starter))) return false;
      await tx`insert into fretgone.funnel_event (flow, step, ref, detail) values ('owner_survey', 'sent', ${s.ref}, ${String(homesOf(people).length)})`;
      return true;
    });
    if (sent) await say(`Your ${noun(s)} is on its way`, [isNotice(s) ? 'It is going out now. Your page shows how many have opened it:' : 'It is going out now. Your page shows the answers as they come in:']);
    return;
  }
  for (let n = 1; n <= 3; n++) if (await firstTime(db, s.ref, `draft:${n}`)) return say(`Your ${noun(s)} has not gone out yet`, ['We read your reply, but nothing has been sent. To send it, reply with the single word YES. To drop it, reply STOP. To change anything, open your page:']);
}

/** 业主回邮件：认得出就记下并回一句；认不出就转给董事，问他一次。 @param {{ db: any, send: any, subject: string, body: string, sender: string, mailbox: string, signed?: boolean, auto?: boolean, now?: Date }} m */
export async function handleSurveyMail({ db, send, subject, body, sender, mailbox, signed = false, auto = false, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined), heard = () => {} }) {
  const ref = surveyReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [s] = await db`select * from fretgone.owner_survey where ref=${ref}`;
  const text = own(body);
  if (!s || !text) return null;
  await withDues(db, s);
  const people = await peopleOf(db, ref);
  const mine = people.filter((p) => p.email?.toLowerCase() === from);
  const robot = auto || isAuto(subject, body);
  if (s.stage === 'draft') {
    const starter = mine.find((p) => p.starter);
    if (!starter || robot) return null;
    await draftReply({ db, send, s, people, me: starter, body, from, signed, now });
    return 'starter';
  }
  const me = mine.find((p) => p.role === 'owner') ?? mine[0];
  const label = me ? `${t(me.name) || from}${me.unit ? `, ${me.unit},` : ''}` : `Someone at ${from}, who is not on your list of owners,`;
  // 发起的董事本来就收这封转发；他的对话接手了（starter-talk.mjs）就不再单发给他。
  const toBoard = async (note) => {
    const board = people.filter((x) => x.role === 'board' && x.email && x.email.toLowerCase() !== from);
    const asked = [s.question, ...(isNotice(s) ? [t(s.background)] : s.options.map((o, i) => `${i + 1}. ${o.text}`))].join('\n');
    const taken = step && me && signed && !robot && board.some((x) => x.starter)
      && await tellStarter(db, { reference: ref, letter: asked }, from, `${label} wrote:\n${text}\n\n${note}`, step).catch((e) => { console.error('Survey talk not told:', ref, e.message); return false; });
    if (taken) heard();
    for (const p of board.filter((x) => !(taken && x.starter))) await send(p.email, letter(s, p.id, `A reply to your ${noun(s)}`, [`${label} wrote:`, '', text, '', `To answer, write to ${from}. ${note} Your page:`])).catch(() => {});
  };
  const NOT_COUNTED = `This email was not counted as an answer to the ${noun(s)}.`;
  const homes = new Set(mine.filter((p) => p.role === 'owner').map((p) => p.home));
  if (isNotice(s)) { await toBoard('This is a reply to your note.'); return me ? me.role : 'stranger'; }
  if (me?.role !== 'owner' || robot) { await toBoard(NOT_COUNTED); return me ? me.role : 'stranger'; }
  const say = (subj, lines) => send(from, letter(s, me.id, subj, lines)).catch(() => {});
  const open = s.stage === 'open' && new Date(s.close_at).getTime() > now.getTime();
  const read = signed && homes.size === 1 ? readAnswer(s, body) : null;
  const got = read && 'picked' in read ? read : null;
  if (!open) {
    await toBoard(NOT_COUNTED);
    if (got && await firstTime(db, ref, `late:${me.id}`)) await say(`The ${noun(s)} has closed`, [`The ${noun(s)} closed before this reply arrived, so it was not counted.`, '', 'Your page:']);
    return me.role;
  }
  if (got && await recordReply(db, ref, me, got.picked, 'comment' in got ? got.comment : '')) {
    if (got.extra) await toBoard(`It was counted as ${picks(s, got.picked).join(' ')}`);
    await say('Your answer is in', [`We recorded this for ${kindOf(s).named ? 'you' : `your home${me.unit ? ` (${me.unit})` : ''}`}:`, '', ...picks(s, got.picked), ...('comment' in got && got.comment ? ['', got.comment] : []), '', `If that is not what you meant, reply to this email ${kindOf(s).how ? 'again' : 'with the right number'}. You can change it until ${s.close_text}.`, '', seenBy(s), '', 'Your page:']);
    return me.role;
  }
  await toBoard(NOT_COUNTED);
  const before = (await answersOf(db, ref)).some((a) => a.home === me.home);
  if (await firstTime(db, ref, `mail:${me.id}`)) {
    if (!signed || homes.size !== 1) await say('One more step to count your answer', [`${Who(s)} has your message. ${before ? 'Your earlier answer has not changed. To change it,' : 'To count your home’s answer,'} choose on your page:`]);
    else if (statementOf(s)) await say('Please write your statement on your page', ['A witness statement needs your full name and your word that you saw it yourself, so an email reply is not counted. Write it on your page:']);
    else if (kindOf(s).how === 'sign') await say('Please add your full name to sign', ['Nothing is signed yet. To sign, reply with the words I SIGN and your full name, for example: I sign, Maria Lopez. If you do not want to sign, reply NO.', '', 'You can also sign on your page:']);
    else await say('Which choice did you mean?', [`We could not tell which choice you meant, so ${before ? 'your earlier answer has not changed' : 'nothing is counted yet'}. Reply with just the number${manyOf(s) ? ', or every number you would accept' : ''}:`, '', ...choices(s, homesOf(people).length, me.home), '', `${Who(s)} also has your message. You can choose on your page instead:`]);
  }
  return me.role;
}
