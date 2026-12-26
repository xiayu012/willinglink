/* 各方各认各的事（2026-12-23，r/HOA ytjx1y：四个租客被协会连罚三笔，协会说找房东，租赁公司说找协会，真正的业主从头到尾没出现）。
不限租客：几方互相推的事都能用，例如漏水时的楼上、楼下、协会、保险公司。所以各方是谁、有几方，都由发起人写，代码里不写死身份。
我们在中间跑完：发起人一件事写一行 → 自己先看一遍再发 → 每方一条链接，逐行选“我来办（哪天前）”或“不归我（原因）” → 没答的提醒一次
→ 到期，或者大家都答了：一封信发给所有人，谁认了什么，没人认的那几行把各自的说法并排列出来 → 再给七天 → 还没人认，完整记录交给发起人。
规矩：
 1) 发起人点“发出”之前，不联系任何人。
 2) 谁答了什么，所有人都看得到：能一直推，就是因为各方只跟其中一方说话。这一条在他们答之前就写明。
 3) 不替发起人断言该谁办。他觉得该谁，写成“某某认为”；真正的依据（租约、章程）由各方自己指出来。
 4) “不归我”必须写原因；“我来办”必须写日期，过了日期我们去问办完没有。
 5) 真正该答的人不在场（管房子的租赁公司背后的业主）：在场的任何一方都能把他加进来，他至少有四天时间。
 6) 对方多半是小区以外的人：信里和页面上不提我们的牌子，只说是发起人用的自动助理。
 7) 回邮件不算回答：转给发起人，并告诉他去自己的页面选。
本身不引法条：这里只是问清谁办。唯一的例外是租客不知道业主是谁：发起人可以点一下，加一行请对方书面告知，读过本州原文的带上那条法（renter-law.mjs）。
网页那边在 lib/fretgone/who-handles；这里是信、收信和时钟。 */
import { end, t } from './owner-survey-count.mjs';
import { cap, label, linesOf, loose, plainDay } from './who-handles-lines.mjs';
import { personKey } from './violation-link.mjs';
import { askDueStep } from './due-step-call.mjs';
import { tellAnswers, tellStarter } from './starter-talk.mjs';

const DAY = 864e5;
export const FOLLOW_DAYS = 7;
const TAG = /\[FG-WH-([a-z0-9]{10})\]/i;
export const whoReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const whoTag = (ref) => `[FG-WH-${ref}]`;
const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const whoUrl = (id) => `${base()}/who-handles/${personKey(id, 'who')}`;

const short = (x) => t(x).replace(/\s+/g, ' ').slice(0, 90);
const hello = (p) => (t(p.name) ? `Hello ${t(p.name)},` : 'Hello,');
const letter = (c, id, subject, lines) => ({ subject: `${subject} ${whoTag(c.ref)}`, body: [...lines, '', whoUrl(id)].join('\n') });
const starterOf = (people) => people.find((p) => p.starter);
const sentFor = (s) => `Sent for ${label(s)} by the automated assistant they use.`;
const and = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list.at(-1)}`);
export const dayText = (at, tz) => new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: tz }).format(new Date(at));

// ---- 信 ----
export const startMail = (c, p) => letter(c, p.id, 'Read your list, then send it to everyone', [
  'Your list is ready. No one has been contacted yet.', '', 'Open your page, check the wording, and send it. Our AI assistant then gives each person their own link, reminds the ones who are silent, and sends the lines no one takes back to all of them.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);

/** 发起人在自己页面上看到的预览也是这一封。by：谁把他加进来的（发起人自己加的不写）。 */
export function inviteMail(c, p, people, items, by) {
  const s = starterOf(people);
  const lines = linesOf(items, people, []);
  return letter(c, p.id, `Who handles what at ${short(c.place)}: please answer by ${dayText(c.reply_at, c.tz)}`, [
    hello(p), '',
    ...(by ? [`${cap(label(by))} says you have to answer some of this, and added you.`, ''] : []),
    `${cap(label(s))} is asking everyone involved at ${t(c.place)} to say which of these they will handle, so that nothing is left between you.`,
    ...(t(c.background) ? ['', t(c.background)] : []), '',
    ...lines.map((l) => `${l.n}. ${end(l.text)}${l.think ? ` ${t(s.name) || 'The sender'} thinks this is for ${end(l.think === label(p) ? 'you' : l.think)}` : ''}`), '',
    `On your page, choose “I will handle it” with a date, or “Not mine” with the reason, on each line, by ${dayText(c.reply_at, c.tz)}. Everyone on this list sees every answer: ${end(and(people.map(label)))}`, '',
    'If someone else has to answer, such as the owner of a home you manage, add them on your page and they get their own link.', '',
    'After that day, all of you get one letter with the lines no one took and what each of you answered.', '',
    sentFor(s), '', 'Your page (it is only for you, so please do not forward it):']);
}

export const remindMail = (c, p, people, left) => letter(c, p.id, `Still waiting for your answer: ${short(c.place)}`, [
  hello(p), '', `${cap(label(starterOf(people)))} has no answer from you yet on:`, '', ...left.map((l) => `${l.n}. ${end(l.text)}`), '',
  `Please answer by ${dayText(c.reply_at, c.tz)}. After that day your lines go to everyone on the list as not answered.`, '', sentFor(starterOf(people)), '', 'Your page:']);

const said = (l) => [...l.noes.map((x) => `   ${cap(x.who)}: not mine. ${end(x.note)}`), ...l.silent.map((x) => `   ${cap(x)}: has not answered.`)];
const took = (l) => `${l.n}. ${end(l.text)} ${l.takers.map((x) => `${cap(x.who)} will handle it by ${plainDay(x.by)}.${t(x.note) ? ` ${end(x.note)}` : ''}`).join(' ')}`;
const report = (lines) => {
  const ok = lines.filter((l) => l.state === 'taken'), done = lines.filter((l) => l.state === 'done'), no = loose(lines);
  return [
    ...(no.length ? ['No one has taken:', ...no.flatMap((l) => [`${l.n}. ${end(l.text)}`, ...said(l)]), ''] : []),
    ...(ok.length ? ['Taken:', ...ok.map(took), ''] : []),
    ...(done.length ? ['Done:', ...done.map((l) => `${l.n}. ${end(l.text)}`), ''] : []),
  ];
};
/** 到期或都答完了，还有几行没人认：同一封发给所有人。 */
export const followMail = (c, p, people, lines) => letter(c, p.id, `No one has taken ${loose(lines).length === 1 ? 'one matter' : `${loose(lines).length} matters`} at ${short(c.place)}`, [
  hello(p), '', 'Here is what each of you answered.', '', ...report(lines),
  ...(p.starter ? ['Everyone on the list has this same letter.', `They have until ${dayText(c.follow_at, c.tz)} to take a line, or to name the document that puts it on someone else. You can take a line yourself too.`]
    : [`By ${dayText(c.follow_at, c.tz)}, please either take the line, or name the document and the section that put it on someone else. A lease, a management agreement or the recorded rules usually say.`, '',
      `After that day, ${label(starterOf(people))} gets the full record: who was asked, what each of you answered, and when.`, '', sentFor(starterOf(people))]), '', 'Your page:']);

export const agreedMail = (c, p, people, lines) => letter(c, p.id, `Every matter at ${short(c.place)} now has someone`, [
  hello(p), '', ...report(lines), 'When a date has passed, we ask the person who gave it whether it is done.', '', ...(p.starter ? [] : [sentFor(starterOf(people)), '']), 'Your page:']);

export const closedMail = (c, p, people, lines) => letter(c, p.id, `Everything on the list for ${short(c.place)} is done`, [
  hello(p), '', ...lines.map((l) => `${l.n}. ${end(l.text)} Done.`), '', ...(p.starter ? [] : [sentFor(starterOf(people)), '']), 'Your page:']);

/** 最后一封只给发起人。主题不带编号：他回这封，就由我们的 AI 接着帮他想下一步。 */
export const finalMail = (c, p, lines) => ({ subject: `What is still open at ${short(c.place)}`, body: [
  hello(p), '', ...report(lines), 'Your page has the full record to print: who was asked, what each one answered, and when. No one can say later that they were not asked.', '',
  'Reply to this email with what you want to do next. Our AI assistant reads it and can write the next letter to the one who should act.', '', 'Your page:', whoUrl(p.id)].join('\n') });

/** 有人答了：告诉发起人，一次提交一封。 */
export const answeredMail = (c, s, p, lines) => letter(c, s.id, `${cap(label(p))} answered`, [
  hello(s), '', ...lines.map((l) => { const y = l.takers.find((x) => x.id === p.id), n = l.noes.find((x) => x.id === p.id); return y ? `${l.n}. ${end(l.text)} Will handle it by ${plainDay(y.by)}.${t(y.note) ? ` ${end(y.note)}` : ''}` : n ? `${l.n}. ${end(l.text)} Not mine: ${end(n.note)}` : ''; }).filter(Boolean), '', 'Your page:']);

export const addedMail = (c, s, p, by) => letter(c, s.id, `${cap(label(by))} added ${label(p)}`, [
  hello(s), '', `${cap(label(by))} says ${label(p)} has to answer. We sent them your list and their own link.${c.moved ? ` To give them time, the last day is now ${dayText(c.stage === 'open' ? c.reply_at : c.follow_at, c.tz)}.` : ''}`, '', 'Your page:']);

export const doneMail = (c, p, people, l) => letter(c, p.id, `Is it done? ${short(l.text)}`, [
  hello(p), '', `You said you would handle this at ${short(c.place)} by ${plainDay(l.takers.find((x) => x.id === p.id)?.by)}:`, '', `${l.n}. ${end(l.text)}`, '', 'On your page, mark it done or give a new date. If we hear nothing in three days, we tell the person who asked.', '', ...(p.starter ? [] : [sentFor(starterOf(people)), '']), 'Your page:']);
export const lateMail = (c, s, l) => letter(c, s.id, `Not marked done: ${short(l.text)}`, [
  hello(s), '', `${cap(and(l.takers.map((x) => `${x.who} said ${plainDay(x.by)}`)))}. We asked, and it is not marked done:`, '', `${l.n}. ${end(l.text)}`, '', 'If it is done, mark it on your page:']);

export const stoppedMail = (c, p, people) => letter(c, p.id, `Withdrawn: who handles what at ${short(c.place)}`, [hello(p), '', `${cap(label(starterOf(people)))} has withdrawn this list. There is nothing more for you to do.`]);

// ---- 接回发起人的网页对话（starter-talk.mjs）。内容只取发起人在页面和信里本来就看得到的。 ----
/** 发给对方的那封，去掉对方的私密链接。 */
const sentLetter = (c, people, items) => inviteMail(c, people.find((p) => !p.starter), people, items).body.split('\n').slice(0, -3).join('\n');
/** 给发起人的通知信去掉称呼和链接。 */
const gist = (m, drop = 3) => m.body.split('\n').slice(2, -drop).join('\n').trim();
export const replyToStarter = (db, c, people, items, sender, words, step) => tellStarter(db, { reference: c.ref, letter: sentLetter(c, people, items) }, sender, words, step);
export const newsToStarter = (db, c, s, p, by, step) => replyToStarter(db, c, by.people, by.items, p.email, gist(s), step);
/** 提交以后再叫网站。 */
export const runDue = (due, step = askDueStep) => Promise.all(due.map((d) => Promise.resolve(step(d)).catch((e) => console.error('Who handles step not run:', d.id, e.message))));

// ---- 排队寄信 ----
/** 发件人名字：发起人以外的人看到的是“Assistant for Dana Cole”，不是我们的牌子。gmail-send.mjs 只收这些字符，别的会退回牌子名，所以先收拾干净。 */
export function sentAs(name) {
  const x = t(name).normalize('NFD').replace(/[^A-Za-z0-9 .,'&()-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return /[A-Za-z]/.test(x) ? `Assistant for ${x}` : 'Automated assistant';
}
export async function queueMail(db, ref, list) {
  if (!list.length) return;
  const [s] = await db`select name from fretgone.who_person where ref=${ref} and starter limit 1`;
  for (const { p, m } of list) if (p.email) await db`insert into fretgone.who_mail (ref, person_id, email, subject, body, sender) values (${ref}, ${p.id}, ${p.email}, ${m.subject}, ${m.body}, ${p.starter ? null : sentAs(s?.name)})`;
}
/** 先抢到再寄，不会寄两遍；网页和时钟都调它。 @param {{ db: any, send: any, ref?: string | null, until?: number }} o */
export async function sendWhoMail({ db, send, ref = null, until = Infinity }) {
  while (Date.now() < until) {
    const [q] = await db`update fretgone.who_mail set status='sending', at=now() where id = (
      select id from fretgone.who_mail where status='queued' and (${ref}::text is null or ref=${ref}) order by id limit 1 for update skip locked) returning id, email, subject, body, sender`;
    if (!q) return;
    let status = 'sent';
    try { const r = await send(q.email, { subject: q.subject, body: q.body, ...(q.sender ? { senderName: q.sender } : {}) }); if (r === 'failed' || r === 'unsure') status = r; } catch { status = 'unsure'; }
    await db`update fretgone.who_mail set status=${status}, at=now() where id=${q.id}`;
  }
}

export const peopleOf = (db, ref) => db`select id, name, part, email, starter, created_at from fretgone.who_person where ref=${ref} and active order by created_at, id`;
export const itemsOf = (db, ref) => db`select id, n, text, suggest, done_at from fretgone.who_item where ref=${ref} order by n`;
export const answersOf = (db, ref) => db`select item_id, person_id, mine, note, to_char(by_date, 'YYYY-MM-DD') as by_date, at from fretgone.who_answer where ref=${ref}`;

/**
 * 看这件事该不该往下走一步，该走就改状态并排好信；在调用者的事务里跑。
 * open → 到期或该答的都答了：没人认的发给所有人（follow），都有人认就是 agreed；follow → 到期还没人认：完整记录给发起人（final）；全办完 → closed。
 * 认了又反悔的，退回 follow，重新给七天。
 */
export async function settle(db, ref, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined)) {
  const [c] = await db`select * from fretgone.who_case where ref=${ref} and stage in ('open', 'follow', 'final', 'agreed') for update`;
  if (!c) return null;
  const people = await peopleOf(db, ref);
  const items = await itemsOf(db, ref);
  const lines = linesOf(items, people, await answersOf(db, ref));
  const no = loose(lines);
  const to = async (stage, mail, who = people) => {
    if (stage === 'follow') c.follow_at = new Date(now.getTime() + FOLLOW_DAYS * DAY);
    await db`update fretgone.who_case set stage=${stage}, follow_at=${c.follow_at ?? null} where ref=${ref}`;
    c.stage = stage;
    // 排着没寄的提醒和旧通知作废：这一封里都有了。
    await db`delete from fretgone.who_mail where ref=${ref} and status='queued'`;
    const answers = report(lines).join('\n').trim();
    const taken = step && await tellAnswers(db, { reference: ref, letter: sentLetter(c, people, items), answers }, `${stage}|${answers}`, step);
    await queueMail(db, ref, who.filter((p) => !(taken && p.starter)).map((p) => ({ p, m: mail(p) })));
    return stage;
  };
  if (lines.every((l) => l.state === 'done')) return to('closed', (p) => closedMail(c, p, people, lines));
  if (!no.length) return c.stage === 'agreed' ? null : to('agreed', (p) => agreedMail(c, p, people, lines));
  if (c.stage === 'agreed') return to('follow', (p) => followMail(c, p, people, lines));
  if (c.stage === 'open' && (new Date(c.reply_at) <= now || no.every((l) => l.state === 'none') && lines.every((l) => l.state !== 'waiting'))) return to('follow', (p) => followMail(c, p, people, lines));
  if (c.stage === 'follow' && new Date(c.follow_at) <= now) return to('final', (p) => finalMail(c, p, lines), people.filter((p) => p.starter));
  return null;
}

/** 每 10 分钟：到期往下走、提醒没答的、问认了的人办完没有、寄排队的信。 */
export async function whoClock({ db, send, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  await db`update fretgone.who_mail set status='unsure' where status='sending' and at < now() - interval '1 hour'`;
  const due = [];
  const take = step && ((d) => due.push(d));
  const rows = await db`select * from fretgone.who_case where stage in ('draft', 'open', 'follow', 'final', 'agreed') and created_at > now() - interval '200 days'`;
  for (const c of rows) {
    try { await tick(c); } catch (e) { console.error('Who handles clock failed:', c.ref, e.message); }
  }
  await sendWhoMail({ db, send, until: Date.now() + 120_000 });
  if (step) void runDue(due, step);

  /** 打记号和排信同一个事务：要么都成，要么下次再来。 */
  async function once(ref, mark, list) {
    await db.begin(async (tx) => {
      const [first] = await tx`update fretgone.who_case set marks=array_append(marks, ${mark}) where ref=${ref} and not (${mark} = any(marks)) returning ref`;
      if (first) await queueMail(tx, ref, list);
    });
  }
  async function tick(c) {
    const hours = (d) => (new Date(d).getTime() - now.getTime()) / 36e5;
    if (c.stage !== 'draft' && await db.begin((tx) => settle(tx, c.ref, now, take))) return;
    const people = await peopleOf(db, c.ref);
    const s = starterOf(people);
    if (c.stage === 'draft') {
      if (hours(c.created_at) < -24 && hours(c.reply_at) > 48) await once(c.ref, 'draft', [{ p: s, m: letter(c, s.id, 'Your list has not gone out yet', ['No one has been contacted. Open your page, check it, and send it:']) }]);
      return;
    }
    const lines = linesOf(await itemsOf(db, c.ref), people, await answersOf(db, c.ref));
    // 到期前两天提醒一次；刚加进来不到一天的不催。
    if (c.stage === 'open' && hours(c.reply_at) <= 48) {
      for (const p of people) {
        if (p.starter || hours(p.created_at) > -24 || hours(c.sent_at) > -24) continue;
        const left = lines.filter((l) => l.state !== 'done' && l.silent.includes(label(p)) && !l.takers.length);
        if (left.length) await once(c.ref, `ask:${p.id}`, [{ p, m: remindMail(c, p, people, left) }]);
      }
    }
    for (const l of lines) {
      if (l.state !== 'taken') continue;
      // 日期当天算他的，过了那天再问；记号带日期，改了新日期就重新算。
      for (const x of l.takers) if (hours(`${x.by}T23:59:59Z`) < -12) await once(c.ref, `due:${l.id}:${x.id}:${x.by}`, people.filter((p) => p.id === x.id).map((p) => ({ p, m: doneMail(c, p, people, l) })));
      const last = l.takers.map((x) => x.by).sort().at(-1);
      if (hours(`${last}T23:59:59Z`) < -84 && !l.takers.every((x) => x.id === s.id)) await db.begin(async (tx) => {
        const mark = `late:${l.id}:${last}`;
        const [first] = await tx`update fretgone.who_case set marks=array_append(marks, ${mark}) where ref=${c.ref} and not (${mark} = any(marks)) returning ref`;
        if (!first) return;
        const m = lateMail(c, s, l);
        if (take && await tellAnswers(tx, { reference: c.ref, letter: sentLetter(c, people, await itemsOf(tx, c.ref)), answers: gist(m) }, mark, take)) return;
        await queueMail(tx, c.ref, [{ p: s, m }]);
      });
    }
  }
}

// ---- 收信 ----
const own = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 5000);
};
/** 回邮件：转给发起人，带上他的邮箱；还有行没答的，告诉他去页面选（每人只告诉一次，免得和自动回复来回）。 */
export async function handleWhoMail({ db, send, subject, body, sender, mailbox, signed = false, auto = false, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const ref = whoReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [c] = await db`select * from fretgone.who_case where ref=${ref}`;
  const text = own(body);
  if (!c || c.stage === 'draft' || !text) return null;
  const people = await peopleOf(db, ref);
  const me = people.find((p) => p.email?.toLowerCase() === from && !p.starter) ?? people.find((p) => p.email?.toLowerCase() === from);
  if (me?.starter) return null;
  const s = starterOf(people);
  const taken = !!(step && me && signed && !auto) && await replyToStarter(db, c, people, await itemsOf(db, ref), from, `${cap(label(me))} (${from}) wrote:\n${text}`, step);
  if (!taken) await send(s.email, letter(c, s.id, 'A reply to your list', [`${me ? cap(label(me)) : `Someone at ${from}, who is not on your list,`} wrote:`, '', text, '', `To answer, write to ${from}. An email does not count as an answer on the list. Your page:`])).catch(() => {});
  if (me && ['open', 'follow', 'final'].includes(c.stage)) {
    const left = linesOf(await itemsOf(db, ref), people, await answersOf(db, ref)).some((l) => l.silent.includes(label(me)));
    const first = left && (await db`update fretgone.who_case set marks=array_append(marks, ${`mail:${me.id}`}) where ref=${ref} and not (${`mail:${me.id}`} = any(marks)) returning ref`).length > 0;
    if (first) await send(from, { ...letter(c, me.id, 'One more step to record your answer', [`${cap(label(s))} has your message. To put your answer on the list for everyone, choose on your page:`]), senderName: sentAs(s.name) }).catch(() => {});
  }
  // 'taken'：已经交给发起人的对话，unanswered-mail.mjs 不能再回“没转给任何人”。
  return taken ? 'taken' : me ? 'party' : 'stranger';
}
