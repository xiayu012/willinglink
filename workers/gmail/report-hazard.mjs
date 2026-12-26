// 协会不管停水、污水、消防、建筑安全时，向有执法权的部门举报（2026-12-23）。
// 起因：r/fuckHOA 1trgbiq，北卡乡下一百多人的社区，协会辞掉污水操作员，水泵没人管烧毁，联排住户从 5 月 7 日起没水，协会还要每户交 1000 美元。
// 给董事会写信没有用；州里能查、能下命令、能罚。所以这是绕过协会、直接找管得住它的人。
// 选哪个部门由代码定（hazard-offices.mjs），不问用户。信里只写他说的事，不替他断定违法：违没违法由部门查。
// 法条（2026-12-23 读）：
//   联邦 40 C.F.R. 141.202：公共供水系统出了急性健康风险（例如关键处理环节故障或严重中断），要在知道后 24 小时内通知用水的人。
//     小区自己的水井算不算“公共供水系统”，要看接户数和人数，我们不判断，信里请部门查。
//   持证操作员：各州自己的法条，见 operator-law.mjs，56 个辖区的结论在 law-sweeps.mjs。没读到原句的州，信里只问有没有，不引法条。
// 期限：只有部门自己写明答复时间的才照写（hazard-offices.mjs 的 days）；其余的 10 个工作日是我们的请求，信里也只说“请”。
// 举报可能是公开记录，会带上他的名字：页面上先讲清楚。没有读到各州“举报后不许报复”的法条，所以不写这种保证。
// 霉菌、潮湿（2026-12-23 加）：哪些地方有规定、管不管得到自住业主，见 mold-law.mjs。没读到规定的地方不出信、不指部门，照实说。
//   信里请检查员找水从哪来，因为光说有霉菌，协会会推给住户没开窗；不替他断定是谁的责任。
// 寄出以后跟到底：主题带 [FG-RH-xxxxxxxx] 抄送 contact@；三个工作日问编号，到期问结果，没人管就给下一级的办法和写好的催问信。
import { mailField } from './contest-lien.mjs';
import { parseDate } from './court-date.mjs';
import { filingReceipt } from './filing-receipt.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { EPA_FORM, fireMarshal, HAZARD_STATES, hazardOffice } from './hazard-offices.mjs';
import { MOLD_LAW } from './mold-law.mjs';
import { OPERATOR_LAW } from './operator-law.mjs';
import { addBusinessDays } from './resale-docs.mjs';

export { HAZARD_STATES, MOLD_LAW };
const bare = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
const prose = (x) => {
  const v = String(x ?? '').trim();
  return v && !/[.!?]["')]?$/.test(v) ? `${v}.` : v;
};

/** 页面上选的五类事。 */
export const HAZARDS = {
  water: 'No running water, or water that may not be safe',
  sewage: 'Sewage backing up, leaking or not being treated',
  fire: 'Fire danger: alarms, sprinklers, exits or wiring',
  building: 'Part of the building may fail: balcony, stairs, wall or roof',
  mold: 'Mold or damp that keeps coming back',
  // 小区泳池不安全归当地卫生部门，不归饮用水部门（2026-12-23，r/HOA 1mtrstn：县里关过的泳池，协会没修就重开）。
  pool: 'Shared swimming pool that is not safe to use',
};
/** 信里的说法，也是跟进邮件认回来的依据：改字要两边一起想。 */
const PROBLEM = { water: 'Drinking water', sewage: 'Sewage and wastewater', fire: 'Fire safety', building: 'Building safety', mold: 'Mold and damp', pool: 'Swimming pool safety' };
export const RUNS = { association: 'The association', company: 'A private utility company', public: 'The city, county or a public district', unsure: 'I do not know' };
export const OPERATOR = { gone: 'They left or were let go', here: 'There is one', unsure: 'I do not know' };

const isWater = (kind) => kind === 'water' || kind === 'sewage';
/** 这个州没有读到管得到自住业主的霉菌、潮湿规定：不出信，也不指部门。 */
export const noMoldRule = (p) => p.kind === 'mold' && HAZARD_STATES.includes(p.state) && !MOLD_LAW[p.state];
const local = (kind, state) => (kind === 'mold' ? MOLD_LAW[state].office : kind === 'fire' ? 'fire marshal' : kind === 'pool' ? 'health department' : 'building department');

/**
 * 举报给谁：水和污水是州里的部门；消防、建筑和多数地方的霉菌是当地的，above 是上一级。
 * @param {{ state: string, kind: string, place?: string }} p
 * @returns {{ office: import('./hazard-offices.mjs').Office, local: boolean, above?: { name: string, tel: string, url: string } | null }}
 */
export function hazardRoute(p) {
  const office = p.kind === 'mold' ? MOLD_LAW[p.state]?.state : p.kind === 'pool' ? null : hazardOffice(p.state, p.kind);
  if (office) return { office, local: false };
  // 还没说是哪类事：先不指部门
  if (!PROBLEM[p.kind] || (p.kind === 'mold' && !MOLD_LAW[p.state])) return { office: { name: 'office in charge', url: '' }, local: false };
  const where = [bare(p.place), p.state].filter(Boolean).join(', ');
  return {
    office: { name: `${bare(p.place) || 'city or county'} ${local(p.kind, p.state)}`, url: `https://www.google.com/search?q=${encodeURIComponent(`${where} ${local(p.kind, p.state)} ${p.kind === 'mold' ? 'request a housing inspection' : 'report a safety hazard'} official site`)}` },
    local: true,
    above: p.kind === 'fire' ? fireMarshal(p.state) : null,
  };
}
/** 部门收邮件就填好地址；只收表格或电话的返回空。 */
export const hazardEmail = (p) => hazardRoute(p).office.email ?? '';
/** 能不能发邮件：只有网上表格的不能；当地部门、只给了电话的州部门，打电话或上官网问到地址就能发。 */
export const byEmail = (p) => {
  const { office } = hazardRoute(p);
  return !!PROBLEM[p.kind] && !noMoldRule(p) && (!!office.email || !office.form);
};

/** 请部门查的几件事。 */
function requests(p) {
  const law = OPERATOR_LAW[p.state]?.[p.kind];
  const mold = p.kind === 'mold' ? MOLD_LAW[p.state] : null;
  return [
    'Please send me the report number and the name of the person handling it.',
    'Please inspect, and tell me in writing what you found and what the responsible party has to do, by what date.',
    ...(isWater(p.kind) ? [
      p.operator === 'here'
        ? 'Please check whether the system is being run the way its permit and your rules require.'
        : `Please check whether the system now has ${law ? `the certified operator that ${law} calls for` : 'a certified operator, if your rules require one for a system like this'}, and tell me who that is.`,
    ] : []),
    ...(p.kind === 'water' ? ['Please tell me whether the water is safe to drink, and whether this is a public water system. If it is, please check whether the people who use it were notified in time. Federal rules set 24 hours for an acute risk to health (40 C.F.R. 141.202).'] : []),
    ...(p.kind === 'sewage' ? ['Please check whether untreated sewage is reaching the ground, a stream or a well.'] : []),
    ...(p.kind === 'fire' ? ['Please check the alarms, sprinklers, exits and wiring that serve this building, and the records of their last inspection.'] : []),
    ...(p.kind === 'building' ? ['Please tell us whether the area has to be closed until it is repaired.'] : []),
    ...(p.kind === 'pool' ? ['Please check the water, the pump and filter, the fence and gates and the other safety equipment, and tell me whether the pool may stay open. If it was closed by an inspector before, please check what was required to reopen it and whether that was done.'] : []),
    ...(mold ? [
      `Please check this against ${mold.cite}. ${mold.says}`,
      'Please look for where the water comes from: the roof, the outside walls, drainage, sprinklers that hit the building, pipes inside shared walls, or another unit.',
      'Please look at the shared parts of the building next to the damp area too, not only inside the home.',
    ] : []),
    'If this belongs to another office, please send it there and tell me which one.',
  ];
}

const RUN_LINE = { association: (p) => bare(p.hoaName) || 'The homeowners association', company: () => 'A private utility company', public: () => 'A city, county or public district' };

export function hazardLetter(p) {
  if (!HAZARD_STATES.includes(p.state) || noMoldRule(p)) return '';
  const row = (k, v) => (bare(v) ? [`${k}: ${bare(v)}`] : []);
  const say = (k, v) => (bare(v) ? [`${k}: ${prose(v)}`, ''] : []);
  const { office } = hazardRoute(p);
  return [
    `To the ${office.name.replace(/^the /i, '')}:`, '',
    p.kind === 'mold' ? 'I am reporting mold or damp that keeps coming back where I live, and asking for an inspection.' : 'I am reporting a safety problem where I live and asking for an inspection.', '',
    `State: ${p.state}`,
    ...row('Problem', PROBLEM[p.kind]),
    ...row('Place', [bare(p.home), bare(p.place)].filter(Boolean).join(', ')),
    ...row('Community', p.hoaName),
    ...(isWater(p.kind) && RUN_LINE[p.runs] ? row('System run by', RUN_LINE[p.runs](p)) : []),
    '',
    ...say('What is happening', p.what),
    ...say('Since', p.since),
    ...(isWater(p.kind) && p.operator === 'gone' ? ['The person who operated the system has left or was let go. I do not know of anyone who has taken over.', ''] : []),
    ...say('Who is affected', p.people),
    ...say('What the board was told, and what it said', p.told),
    ...requests(p).flatMap((x, i) => [`${i + 1}. ${x}`]), '',
    'Please reply within 10 business days if you can. This is what I have seen or been told. The association may have more information, and I can send photos or show an inspector where it is.', '',
    ...(bare(p.name) ? [bare(p.name)] : []),
    ...(bare(p.phone) ? [bare(p.phone)] : []),
  ].join('\n').trim();
}

// ---------------- 邮件跟进 [FG-RH-…] ----------------

const TAG = /\[FG-RH-([a-z0-9]{6,12})\]/i;
export const hazardTag = (ref) => `[FG-RH-${ref}]`;
export const hazardReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const hazardSubject = (p, ref) => `Safety report: ${(PROBLEM[p.kind] ?? 'hazard').toLowerCase()}${bare(p.place) ? `, ${bare(p.place)}` : ''}${ref ? ` ${hazardTag(ref)}` : ''}`;

/** 只收表格或电话的部门：他交完之后发给我们的一封，只有日期和部门，不带举报内容。 */
export function hazardFiledMail(ref, p, dateText, number = '') {
  return {
    subject: hazardSubject(p, ref),
    body: [`FILED ${dateText}`, `State: ${p.state}`, `Problem: ${PROBLEM[p.kind]}`, ...(bare(p.place) ? [`Place: ${bare(p.place)}`] : []), ...(bare(number) ? [`Report number: ${bare(number)}`] : [])].join('\n'),
  };
}

export function parseHazard(body) {
  const field = (label) => mailField(body, label);
  const state = HAZARD_STATES.find((s) => s.toLowerCase() === field('State').toLowerCase());
  const kind = Object.keys(PROBLEM).find((k) => PROBLEM[k].toLowerCase() === field('Problem').toLowerCase());
  return state && kind && !noMoldRule({ state, kind }) ? { state, kind, facts: { place: field('Place').slice(0, 200), number: field('Report number').slice(0, 60) } } : null;
}

const COMMANDS = [
  ['filed', /^filed\b/i],
  ['number', /^(report )?(number|no\.|#)\s*:?\s*\S/i],
  ['nothing', /^(nothing|no (reply|answer|response|one))\b/i],
  ['answered', /^(answered|inspected|they (came|inspected|answered))\b/i],
  ['fixed', /^(fixed|repaired|resolved)\b/i],
  ['done', /^(done|stop)\b/i],
];
/** 只看他自己写的第一行。 */
export function hazardCommand(body) {
  const l = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('>')) || '';
  const kind = COMMANDS.find(([, re]) => re.test(l))?.[0] ?? 'other';
  return { kind, date: kind === 'filed' ? parseDate(l) : null, number: kind === 'number' ? l.replace(/^(report )?(number|no\.|#)\s*:?\s*/i, '').slice(0, 60) : '' };
}

const officeOf = (c) => hazardRoute({ state: c.state, kind: c.kind, place: c.facts?.place });
/** 哪天该有回音：部门自己写明的天数，没写就 10 个工作日。 */
export const hazardDue = (c, date) => {
  const days = officeOf(c).office.days;
  return days ? addDays(date, days) : addBusinessDays(date, 10);
};
export function hazardNext(c, after, today) {
  const later = (d) => (d > today ? d : addDays(today, 1));
  if (!after && c.stage === 'open' && !c.facts?.number) return { step: 'number', on: later(addBusinessDays(c.date, 3)) };
  if ((!after || after === 'number') && c.stage === 'open') return { step: 'answer', on: later(c.due) };
  if (after === 'check') return null;
  return { step: 'check', on: later(addDays(today, 21)) };
}

const mail = (ref, subject, lines) => ({ subject: `${subject} ${hazardTag(ref)}`, body: [...lines, '', 'FretGone'].join('\n') });
const STOP = 'Reply DONE at any time and we stop.';
const DANGER = { water: 'If anyone is sick, call a doctor. If the water looks or smells wrong, do not drink it until the office says it is safe.', sewage: 'Keep children and pets away from it.', fire: 'If there is smoke, fire or a gas smell, leave and call 911.', building: 'If it moves, cracks or sags, stay off it and call 911.', pool: 'Until the office says it is safe, keep children and others out of the pool.', mold: 'If it makes breathing harder, stay out of that room and call a doctor. Take photos before you clean anything.' };
/** 怎么联系这个部门。 */
function reach(c) {
  const { office, local: near } = officeOf(c);
  const lines = [
    ...(office.tel ? [`Phone: ${office.tel}`] : []),
    ...(office.urgent && office.urgent !== office.tel ? [`Urgent or after hours: ${office.urgent}`] : []),
    ...(near ? [] : [`${office.form ? 'Form' : 'Website'}: ${office.url}`]),
    ...(office.tip ? [office.tip] : []),
  ];
  return near ? [`Call the ${office.name}. Its number is on the city or county website.`] : [office.name, ...lines];
}

export function hazardAck(c) {
  const { office } = officeOf(c);
  return mail(c.reference, `We are watching for an answer by ${human(c.due)}`, [
    `Your report is dated ${human(c.date)}. ${office.days ? `The office says it gets back to people within ${office.days} days, so we look again on` : 'We asked for an answer within 10 business days, which is'} ${human(c.due)}.${office.days ? '' : ' That is our request, not a legal deadline.'}`, '',
    ...(c.facts?.number ? [`Report number: ${c.facts.number}`] : ['When they give you a report number, reply NUMBER and the number.']),
    'If they answer or come out, reply ANSWERED.', '',
    DANGER[c.kind], '',
    'Keep a short log: the date, what you see, and a photo each time.', STOP,
  ]);
}

export function hazardStepMail(c, step) {
  if (step === 'number') return mail(c.reference, 'Do you have a report number?', [
    'With a number, nobody can say the report never arrived. If you have one, reply NUMBER and the number.', '',
    'If not, call and ask for it:', ...reach(c), '',
    'Say: "I sent a report. What is its number, and who has it?"', STOP,
  ]);
  if (step === 'answer') return mail(c.reference, 'Did they answer?', [
    `It is ${human(c.due)}. Reply with one line:`, '',
    'ANSWERED, if they wrote, called or came out.',
    'NOTHING, if nobody did. We send you the next step.',
    'FIXED, if the problem is gone.',
  ]);
  return mail(c.reference, 'Is it fixed?', [
    'Reply FIXED if it is.',
    'Reply NOTHING if it is not and nobody is acting. We send you the next step.',
  ]);
}

/** 部门没动静：先催一次要文件，再往上一级。 */
export function hazardUpMail(c) {
  const { office, above, local: near } = officeOf(c);
  const who = {
    water: ['The U.S. Environmental Protection Agency oversees the states on drinking water. Use its form and say which state office you wrote to and when:', EPA_FORM],
    sewage: ['The U.S. Environmental Protection Agency enforces the federal law on sewage that reaches streams, lakes and other waters. Use its form and say which state office you wrote to and when:', EPA_FORM],
    fire: above ? [`Call the ${above.name}${above.tel ? ` at ${above.tel}` : ''}. Say the local fire marshal has not answered.`, ...(above.url ? [above.url] : [])] : ['Call the fire department and ask for the officer in charge of inspections.'],
    building: ['Write to the city manager or the county administrator, and copy your council member or commissioner. The building department answers to them.'],
    // 各州的卫生局、执法处归谁管不一样：只说“市政府里的人能去问”，不说谁管谁。
    mold: near
      ? ['Write to your city or town manager, or the county administrator, and copy your council member. Ask them to find out why nobody inspected.']
      : [c.state === 'District of Columbia' ? 'Write to your council member and ask that office to find out why nobody inspected.' : 'Write to your state senator or assembly member and ask that office to find out why nobody inspected.'],
  }[c.kind];
  return mail(c.reference, 'Nobody answered: do these two things', [
    '1. Send this to the same office today. It asks for the file, so someone has to open it.', '',
    '---',
    `To the ${office.name}:`, '',
    `On ${human(c.date)} I reported a ${PROBLEM[c.kind].toLowerCase()} problem${c.facts?.place ? ` at ${c.facts.place}` : ''}${c.facts?.number ? `, report number ${c.facts.number}` : ''}. I have had no answer.`, '',
    'Please tell me who has the report, whether anyone has inspected, and when I will hear from you. Please also treat this as a request under the public records law for the report, any inspection notes, and any letters between your office and the association about it.',
    '---', '',
    `2. Go one level up. ${who[0]}`, ...who.slice(1), '',
    ...(isWater(c.kind) ? ['If a private utility company runs the system, also complain to your state utility commission, which regulates such companies.', ''] : []),
    DANGER[c.kind], '',
    'We ask you again in three weeks. Reply ANSWERED or FIXED any time.', STOP,
  ]);
}

export const hazardAnsweredMail = (c) => mail(c.reference, 'Get what they found in writing', [
  'Ask the person who came or called for these three things by email:', '',
  '1. A copy of the inspection report or notes.',
  '2. What the association or the company was told to do, and by what date.',
  '3. What the office does if that date passes.', '',
  'Send the finding to the board the same day and ask it to confirm the date in writing. A finding from the office is stronger than anything you can say yourself, in a meeting or in court.', '',
  'We ask you in three weeks whether it was fixed.', STOP,
]);

/** 带标签的来信（他的举报抄送给我们，或他回的一行）。返回 true 表示归我们处理。 */
export async function handleHazardMail({ db, send, subject, body, sender, mailbox = 'contact@fretgone.com', today = fineToday() }) {
  const reference = hazardReference(subject);
  if (!reference || !sender || sender === mailbox) return false;
  const [c] = await db`select reference, owner_email, state, kind, facts, stage, next_step, to_char(filed_on,'YYYY-MM-DD') as date, to_char(due_on,'YYYY-MM-DD') as due from fretgone.hazard_report where reference=${reference}`;
  if (c && c.owner_email !== sender) return true; // 部门“回复全部”时也会到这里：不替他读，他自己也收到了
  const answer = (m) => send(sender, m).catch((e) => console.error('Hazard mail failed:', reference, e.message));
  const event = (step) => db`insert into fretgone.funnel_event (flow, step, ref) values ('report_hazard', ${step}, ${reference})`.catch(() => {});
  const { kind, date, number } = hazardCommand(body);
  if (!c || kind === 'filed') {
    const p = c || parseHazard(body);
    if (!p) return true; // 认不出州和哪类事：多半是别人在这条线上说话
    const on = date && date <= today ? date : today;
    const due = hazardDue(p, on);
    const row = { ...p, reference, date: on, due, stage: 'open' };
    const n = hazardNext(row, '', today);
    await db`insert into fretgone.hazard_report (reference, owner_email, state, kind, facts, filed_on, due_on, stage, next_step, next_on)
      values (${reference}, ${sender}, ${p.state}, ${p.kind}, ${db.json(p.facts)}, ${on}, ${due}, 'open', ${n?.step ?? null}, ${n?.on ?? null})
      on conflict (reference) do update set filed_on=excluded.filed_on, due_on=excluded.due_on, stage='open', next_step=excluded.next_step, next_on=excluded.next_on, updated_at=now()`;
    await answer(hazardAck(row));
    await event('filed');
    const number = row.facts?.number;
    await filingReceipt(db, reference, {
      en: `Noted: your safety report is filed, dated ${human(on)}${number ? `, report number ${number}` : ''}. We will email you to ask whether they answered.`,
      zh: `记下了：您的安全隐患举报已递交，日期 ${on}${number ? `，编号 ${number}` : ''}。到时我们发邮件问您对方有没有回应。`,
    });
    return true;
  }
  const move = (stage, facts = c.facts) => {
    const n = stage === 'closed' ? null : hazardNext({ ...c, stage, facts }, stage === 'open' ? 'number' : '', today);
    return db`update fretgone.hazard_report set stage=${stage}, facts=${db.json(facts)}, next_step=${n?.step ?? null}, next_on=${n?.on ?? null}, updated_at=now() where reference=${reference}`;
  };
  if (kind === 'done' || kind === 'fixed') {
    await move('closed');
    await answer(mail(reference, kind === 'done' ? 'Stopped' : 'Good', [kind === 'done' ? 'We will not write to you about this again.' : 'Ask for the inspection report and keep it. If the problem comes back, send a new report and mention this one. We have stopped the reminders.']));
  } else if (kind === 'number') {
    const facts = { ...c.facts, number };
    if (c.stage === 'open') await move('open', facts);
    else await db`update fretgone.hazard_report set facts=${db.json(facts)}, updated_at=now() where reference=${reference}`;
    await filingReceipt(db, reference, { en: `Noted: the report number is ${number}.`, zh: `记下了：举报编号是 ${number}。` });
    await answer(mail(reference, `Saved: ${number}`, ['Give this number every time you call or write.', ...(c.stage === 'open' ? [`We ask you on ${human(c.due > today ? c.due : addDays(today, 1))} whether they answered.`] : []), STOP]));
  } else if (kind === 'answered') {
    await move('found');
    await answer(hazardAnsweredMail(c));
  } else if (kind === 'nothing') {
    if (c.stage === 'open' && today < c.due) {
      await answer(mail(reference, 'Give it until the date, or call now', [`We asked for an answer by ${human(c.due)}. If it is getting worse, do not wait for that day. Call:`, ...reach(c), '', DANGER[c.kind], STOP]));
      return true;
    }
    await move('up');
    await answer(hazardUpMail(c));
  } else {
    if (c.stage !== 'closed') await answer(mail(reference, 'Please answer with one line', ['Here we only read one-line answers: NUMBER and the number, ANSWERED, NOTHING, FIXED, or DONE. Write to contact@fretgone.com in a new email for anything else.']));
    return true;
  }
  await event(kind);
  return true;
}

/** 到期的提醒：先排好下一次再发，不重复发。 */
export async function hazardClock({ db, send, today = fineToday() }) {
  const rows = await db`select reference, owner_email, state, kind, facts, stage, next_step, to_char(filed_on,'YYYY-MM-DD') as date, to_char(due_on,'YYYY-MM-DD') as due from fretgone.hazard_report where next_on <= ${today} and stage <> 'closed'`;
  for (const c of rows) {
    const n = hazardNext(c, c.next_step, today);
    const [mine] = await db`update fretgone.hazard_report set next_step=${n?.step ?? null}, next_on=${n?.on ?? null}, updated_at=now() where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    await send(c.owner_email, hazardStepMail(c, c.next_step)).catch((e) => console.error('Hazard reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('report_hazard', ${c.next_step}, ${c.reference})`.catch(() => {});
  }
  return rows.length;
}
