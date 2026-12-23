import assert from 'node:assert/strict';
import { californiaAdrNote, neighborRulesBoardLetter, neighborRulesLetter, PROBLEMS } from './neighbor-rules.mjs';

const blank = neighborRulesLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To my neighbor,\n\nI am writing about noise from your unit\./);
assert.match(blank, /1\. Change this by December 23, 2026\./);
assert.match(blank, /If it continues, I will ask the board to step in\./);

const full = neighborRulesLetter({ problem: 'smoke', neighbor: 'Mr. Park', unit: 'Unit 4B', what: 'cigarette smoke in my bathroom', when: 'most evenings', rule: 'no smoking inside units (rules, section 5)', hoaName: 'Bay Vista HOA', name: 'Ana', home: 'Unit 3B', today: '2026-12-16' });
assert.match(full, /^Dear Mr\. Park,/);
assert.match(full, /smoke or odor coming into my home/);
assert.match(full, /What I notice: cigarette smoke in my bathroom\./);
assert.match(full, /ask the board of Bay Vista HOA to step in/);
assert.doesNotMatch(full, /\.\./);

const ca = neighborRulesBoardLetter({ state: 'California', today: '2026-12-16' });
assert.match(ca, /§5975\(a\)/);
assert.match(ca, /by December 23, 2026/);
assert.doesNotMatch(ca, /\[/);
assert.match(neighborRulesBoardLetter({ state: 'Florida', condo: true, today: '2026-12-16' }), /§718\.303\(1\)/);
assert.doesNotMatch(neighborRulesBoardLetter({ state: 'Florida', condo: false, today: '2026-12-16' }), /718\.303/);
for (const s of ['Texas', 'Illinois', '']) assert.doesNotMatch(neighborRulesBoardLetter({ state: s, condo: true, today: '2026-12-16' }), /§/);
for (const k of Object.keys(PROBLEMS)) assert.doesNotMatch(neighborRulesBoardLetter({ problem: k, today: '2026-12-16' }), /your unit|\.\./);
const f = neighborRulesBoardLetter({ problem: 'noise', unit: 'Unit 4B', firstWritten: 'December 10', today: '2026-12-16' });
assert.match(f, /noise from a neighboring unit \(Unit 4B\)\./);
assert.match(f, /I wrote to the owner on December 10\. It has continued\./);
assert.match(californiaAdrNote, /§5930/);
// 杂草/失修/危险
const yard = neighborRulesLetter({ problem: 'yard', today: '2026-12-17' });
assert.match(yard, /the upkeep of the yard or the outside of the home/);
assert.match(neighborRulesLetter({ problem: 'unsafe', today: '2026-12-17' }), /looks unsafe, such as a damaged fence/);
assert.doesNotMatch(yard, /\.\./);
assert.match(neighborRulesLetter({ problem: 'other', today: '2026-12-17' }), /about something at or near our homes that I would like to sort out with you\./);
const again = neighborRulesBoardLetter({ problem: 'smoke', reported: 'January 5', keepPrivate: true, today: '2026-12-18' });
assert.match(again, /I reported this to the association on January 5\. Nothing has changed\./);
assert.match(again, /5\. If the association has decided not to act, tell me the reason in writing/);
assert.match(again, /Please do not give my name to the owner\./);
assert.doesNotMatch(neighborRulesBoardLetter({ problem: 'smoke', today: '2026-12-18' }), /reported this|5\. |do not give my name/);
{
  const { neighborReport } = await import('./neighbor-rules.mjs');
  assert.match(neighborReport({ problem: 'pets', unit: 'Unit 4B', what: 'barking all day' }), /To animal control[\s\S]*\(Unit 4B\)[\s\S]*report number/);
  assert.doesNotMatch(neighborReport({ problem: 'noise' }), /your unit|\[|undefined/);
  assert.equal(neighborReport({ problem: 'parking' }), '');
}
{
  const { neighborRulesLetter, neighborRulesBoardLetter } = await import('./neighbor-rules.mjs');
  assert.match(neighborRulesLetter({ problem: 'pets' }), /report it to animal control/);
  assert.match(neighborRulesBoardLetter({ problem: 'noise' }), /police non-emergency/);
  assert.doesNotMatch(neighborRulesLetter({ problem: 'parking' }), /report it to/);
}
console.log('neighbor-rules tests passed');

{
  const to = neighborRulesLetter({ problem: 'pests', today: '2026-12-19' });
  assert.match(to, /Let a pest control company check your home by December 26, 2026/);
  assert.doesNotMatch(to, /Change this/);
  const board = neighborRulesBoardLetter({ problem: 'pests', today: '2026-12-19' });
  assert.match(board, /treat all the connected homes together/);
  assert.match(board, /health department/);
  assert.doesNotMatch(board, /written notice that the rule applies/);
}

// 报过但没给日期的，不拼出坏句子（2026-12-22）
{
  const { neighborRulesBoardLetter: l } = await import('./neighbor-rules.mjs');
  if (!l({ reported: 'Management sent warnings' }).includes('I have already reported this to the association.')) throw new Error('reported');
  if (!l({ reported: 'March 3' }).includes('on March 3.')) throw new Error('reported date');
}

// 放在公共走道的东西（2026-12-23，1qqs3wv）：不许再写成“您家有破围栏”
{
  const { neighborReport, neighborRulesJointItems, problemKind } = await import('./neighbor-rules.mjs');
  const what = 'A high-frequency sound device next to the common walkway, after chili powder and spike mats were removed';
  for (const p of ['unsafe', 'noise', 'other', 'item_placed_in_shared_area']) {
    const b = neighborRulesBoardLetter({ problem: p, what, reported: 'March 3', state: 'California', today: '2026-12-23' });
    assert.doesNotMatch(b, /your home|fence|undefined|\.\./, p);
    assert.match(b, /1\. Remove it or have it switched off now[\s\S]*5\. Send the owner one written notice that covers all[\s\S]*7\. Check any sound device[\s\S]*8\. If the association has decided not to act/);
  }
  assert.doesNotMatch(neighborRulesBoardLetter({ problem: 'item_placed_in_shared_area', what: 'spike mats in the hallway', today: '2026-12-23' }), /sound device|undefined/);
  assert.match(neighborRulesLetter({ problem: 'unsafe', what }), /what problem you were trying to solve/);
  assert.match(neighborReport({ problem: 'unsafe', what }), /^To the police non-emergency line\n\nI am reporting something put in an area we all share/);
  assert.equal(neighborRulesJointItems({ problem: 'unsafe', what }).length, 4);
  // 相邻的事照旧
  for (const [p, w] of [['unsafe', 'a rotten fence between our yards'], ['noise', 'loud music in the common courtyard'], ['trash', 'bags in the shared hallway'], ['pests', 'mice; we put repellent in the shared hallway'], ['noise', 'a high-pitched alarm inside the unit']]) { assert.equal(problemKind(p, w), p); assert.deepEqual(neighborRulesJointItems({ problem: p, what: w }), []); }
  // 写给董事会时说的是别人家
  assert.doesNotMatch(neighborRulesBoardLetter({ problem: 'unsafe', today: '2026-12-23' }), /your home/);
}
// 邻居进我家院子拍照（2026-12-23）：编号接得上，不写“规则适用”，不追问是谁拍的
{
  const { neighborRulesBoardLetter: b, neighborRulesLetter: n } = await import('./neighbor-rules.mjs');
  const to = n({ problem: 'entering', what: 'you walked past the no trespassing sign to take photos', today: '2026-12-23' });
  if (!/1\. Ask me first before coming[\s\S]*\n2\. Tell me directly[\s\S]*\n3\. Tell me a good time/.test(to) || !to.includes('police non-emergency line')) throw new Error(to);
  const board = b({ problem: 'entering', today: '2026-12-23' });
  if (!board.includes('people coming onto my lot without asking me.') || !board.includes('from the street or their own lot') || board.includes('the rule applies')) throw new Error(board);
}

// 没报批就种树装灯（2026-12-23，1b4g6x6）：问协会批没批，不说他不打理院子，不威胁去市里举报
{
  const { neighborRulesJointItems, problemKind } = await import('./neighbor-rules.mjs');
  const what = 'The neighbor planted about fifty areca palms and installed twenty LED spotlights that shine into our yard. We believe no approval was requested';
  const b = neighborRulesBoardLetter({ problem: 'yard', what, state: 'Florida', reported: 'March 3', today: '2026-12-23' });
  assert.match(b, /a change at a neighboring home that, as I understand it, needed the association's approval first\./);
  assert.match(b, /received an application for each part[\s\S]*how tall the plants may be\. Please ask the owner to keep the lights[\s\S]*\n2\. Tell me in writing[\s\S]*\n5\. If the association has decided not to act/);
  assert.doesNotMatch(b, /upkeep|code enforcement|undefined|your home/);
  assert.match(neighborRulesLetter({ problem: 'yard', what }), /1\. Tell me whether the association approved it[\s\S]*\n2\. Tell me a good time/);
  assert.equal(neighborRulesJointItems({ problem: 'yard', what }).length, 3);
  assert.doesNotMatch(neighborRulesBoardLetter({ problem: 'changed_without_approval', what: 'A shed went up', today: '2026-12-23' }), /plants|lights/);
  for (const [p, w] of [['yard', 'Weeds are waist high and the trees are dead'], ['noise', 'They built a deck without approval and drill at night'], ['other', 'They approved my plan but the neighbor is rude']]) assert.equal(problemKind(p, w), p);
}

// 车被贴着停、现在就用不了（2026-12-23，1938t2m）：要今天的一个电话，不要一周后的书面答复
{
  const { neighborRulesBoardLetter, neighborRulesLetter, boardSubject, problemKind } = await import('./neighbor-rules.mjs');
  const what = "A large pickup with a resident sticker is parked so close I cannot open my driver's door. Ask the board to enforce the parking rule now: have it moved. State: Florida. Property: condominium.";
  const b = neighborRulesBoardLetter({ problem: 'parking', what, state: 'Florida', condo: true, when: 'since the morning of December 22', today: '2026-12-23' });
  assert.match(b, /I need your help today\.\nWhat happened: A large pickup .* driver's door\.\nSince: the morning of December 22\./);
  assert.match(b, /call the owner to move it/);
  assert.doesNotMatch(b, /§|December 30|State:|Ask the board|undefined/);
  assert.equal(boardSubject('parking', what), 'Please call today: a vehicle is blocking mine');
  assert.match(neighborRulesLetter({ problem: 'parking', what }), /move it as soon as you see this/);
  for (const w of ['Guests park across my line every weekend and I cannot open my door', 'A boat has been in the visitor lot for a month', 'Last month a van blocked me in twice'])
    assert.equal(problemKind('parking', w), 'parking', w);
  assert.equal(problemKind('noise', 'I cannot open my window at night'), 'noise');
}
// 抄近路穿院子（2026-12-23，1iztzi8、uw33az）：写给学校和协会，不报警、不谈赔偿责任、不再申请围栏
{
  const { neighborRulesBoardLetter: b, neighborRulesLetter: n, neighborRulesJointItems: j, neighborReport: r, problemKind: k } = await import('./neighbor-rules.mjs');
  const what = 'Kids and parents cut through our yards every day to get to the elementary school';
  for (const p of ['entering', 'other', '', 'people_cutting_through']) assert.equal(k(p, what), 'people_cutting_through');
  assert.equal(k('entering', 'They came into my yard past the no trespassing sign to take photos'), 'entering');
  assert.equal(k('noise', 'Kids cut through the yard and scream'), 'noise');
  const board = b({ problem: 'entering', what, state: 'Florida', reported: 'March 3', hoaName: 'Lake HOA', name: 'Lee Poe', today: '2026-12-23' });
  assert.match(board, /1\. Approve one small[\s\S]*5\. Tell me what the documents allow now[\s\S]*how many votes/);
  const school = n({ problem: 'entering', what, today: '2026-12-23' });
  assert.match(school, /To the principal or manager,[\s\S]*use the sidewalk/);
  for (const x of [board, school]) assert.doesNotMatch(x, /police non|liab|undefined|\.\.|§|FretGone/);
  assert.equal(k('other', 'He cut through my fence to run a wire'), 'other');
  const all = n({ problem: 'entering', what: 'Families from other streets walk across my lawn as a shortcut', today: '2026-12-23' });
  assert.match(all, /^Hello neighbors,[\s\S]*Use the sidewalk or the street/);
  assert.doesNotMatch(all, /principal|staff|next to you/);
  assert.equal(r({ problem: 'entering', what }), '');
  assert.equal(j({ problem: 'entering', what }).length, 5);
  if (process.argv.includes('--print')) console.log(board, '\n=====\n', school);
  console.log('shortcut tests passed');
}
// 吓到人的住户（2026-12-23，1vlu5b3、1wjb6cf）：只要协会做得到的几样；不给对方字条，不猜病，不露名字
{
  const { boardSubject, neighborRulesBoardLetter: b, neighborRulesLetter: n, neighborRulesJointItems: j, neighborReport: r, problemKind: k } = await import('./neighbor-rules.mjs');
  const what = 'She pounded on my door for 40 minutes, threw herself against it and tried to force her way in. She banged on several neighbors\' doors';
  for (const p of ['unsafe', 'noise', 'tenants', 'other', '', 'resident_frightens_people']) assert.equal(k(p, what), 'resident_frightens_people', p);
  assert.equal(k('tenants', 'My tires were slashed'), 'tenants');
  assert.equal(k('tenants', 'He slashed my car tires hours after the owner spoke to him'), 'resident_frightens_people');
  for (const w of ['They slam doors at midnight', 'He bangs on the wall', 'The board threatened us with a fine', 'He threatened me with a lawsuit', 'The dead tree threatens my roof']) assert.equal(k('noise', w), 'noise', w);
  assert.equal(k('pets', 'Their dog chased and threatened me'), 'pets');
  const board = b({ problem: 'unsafe', what, unit: 'Building 4', state: 'Georgia', condo: true, reported: 'August 7', hoaName: 'Peach Condo', name: 'Lee Poe', today: '2026-12-23' });
  assert.match(board, /What happened: She pounded[\s\S]*on August 7\. It has not stopped\.[\s\S]*1\. Send every home[\s\S]*5\. Have the association's attorney[\s\S]*by December 25, 2026[\s\S]*do not give my name/);
  assert.doesNotMatch(board, /§|mental|illness|bipolar|undefined|\.\.|FretGone|damaged fence/i);
  assert.equal(n({ problem: 'unsafe', what }), '');
  assert.equal(j({ problem: 'unsafe', what }).length, 5);
  assert.match(r({ problem: 'unsafe', what }), /who can ask for an emergency evaluation/);
  assert.match(boardSubject('unsafe', what), /act today/);
  if (process.argv.includes('--print')) console.log(board, '\n=====\n', r({ problem: 'unsafe', what }));
}

// 批过，但盖的比图上多（hxjrzq）：不争申诉权，请协会拿批的图对现场。
{
  const { neighborRulesLetter: n, neighborRulesBoardLetter: b, neighborRulesJointItems: j, neighborReport: r, problemKind: k, boardSubject: s } = await import('./neighbor-rules.mjs');
  const what = 'The approved plans did not show a 1,500 square foot addition that blocks my mountain view, and the owner never sent the revised plans they agreed to';
  assert.equal(k('changed_without_approval', what), 'built_beyond_approved_plans');
  assert.equal(k('other', 'They built a shed and never asked for approval'), 'changed_without_approval');
  assert.equal(k('noise', what), 'noise');
  const board = b({ problem: 'other', what, rule: 'guidelines: additions may not materially block views', unit: '14 Ridge Road', reported: 'June 12', today: '2026-12-23' });
  assert.match(board, /not appealing the approval/);
  assert.match(board, /Work that was approved can go on/);
  assert.match(board, /materially block views/);
  assert.match(board, /reported this to the association on June 12/);
  assert.match(n({ problem: 'other', what, today: '2026-12-23' }), /pole or tape/);
  assert.match(r({ problem: 'other', what }), /only about the permit/);
  assert.equal(j({ problem: 'other', what }).length, 5);
  assert.match(s('other', what), /compare the approved plans/);
  if (process.argv.includes('--print')) console.log(board, '\n=====\n', n({ problem: 'other', what, today: '2026-12-23' }));
  console.log('beyond plans tests passed');
}
// 用我家车道（1vx0y50）：先问他缺不缺地方，只向协会要它才答得出的；邻居是理事（1vxgcxn）：请别的理事或物业来回
{
  const { boardSubject, neighborRulesBoardLetter: b, neighborRulesLetter: n, neighborRulesJointItems: j, neighborReport: r, problemKind: k } = await import('./neighbor-rules.mjs');
  const walk = 'You and a worker walk along the side of my driveway to reach your truck';
  const block = 'Your guests keep blocking my driveway every time you have people over';
  for (const p of ['parking', 'entering', 'people_cutting_through', 'other', '']) for (const w of [walk, block, 'Cars turn around in our driveway at night', 'They park across from my driveway']) assert.equal(k(p, w), 'using_my_driveway', `${p}: ${w}`);
  assert.equal(k('parking', 'A car is blocking my driveway'), 'car_blocked_now');
  assert.equal(k('parking', 'A trailer is parked in front of my house'), 'parking');
  assert.equal(k('other', 'Kids take a shortcut through our yards'), 'people_cutting_through');
  assert.equal(k('yard', walk), 'yard');
  const note = n({ problem: 'parking', what: walk });
  assert.match(note, /Ask me first[\s\S]*short of space/);
  assert.doesNotMatch(note, /board|sidewalk|children|copy of this note/i);
  assert.match(n({ problem: 'parking', what: block }), /Keep the end of my driveway clear/);
  const letter = b({ problem: 'parking', what: block, state: 'California', onBoard: true, keepPrivate: true, today: '2026-12-23' });
  assert.match(letter, /1\. Say in writing where extra cars[\s\S]*4\. If the association controls[\s\S]*5\. If the plat[\s\S]*December 30, 2026[\s\S]*other directors or the manager[\s\S]*do not give my name/);
  assert.doesNotMatch(letter, /§|undefined|trespass|\.\./);
  assert.equal(j({ problem: 'parking', what: walk }).length, 3);
  assert.equal(r({ problem: 'parking', what: walk }), '');
  assert.match(boardSubject('parking', walk), /Driveways/);
  const dog = { problem: 'trash', what: 'A dog potty tray and a full waste bin stay on the shared road', state: 'California' };
  assert.match(b({ ...dog, onBoard: true }), /member of the board\. Please have the other directors/);
  assert.doesNotMatch(b(dog), /member of the board/);
  if (process.argv.includes('--print4')) console.log([note, letter, b({ ...dog, onBoard: true })].join('\n=====\n'));
}
