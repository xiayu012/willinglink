import assert from 'node:assert/strict';
import { countyLetter, countySteps, hoaGone, noticedHomesNote, reportedToCounty } from './county-complaints.mjs';

const said = 'My neighborhood had an HOA until about 6 or 7 years ago, when almost 75% of the owners got together and dissolved it. Now a few of the old HOA members keep complaining to the county about me. About once a month, me and a dozen other homes get notices of the complaints. I\'m not in violation of any county rule.';
assert.ok(reportedToCounty(said) && hoaGone(said));
for (const x of ['Our HOA president called code enforcement on us over the shed.', 'My neighbor keeps reporting me to the city about my grass.', 'Someone reported us to code enforcement.', 'These people are contacting the county and complaining. Me and a dozen others get notices of the complaints.']) assert.ok(reportedToCounty(x), x);
for (const x of ['I reported my neighbor to the city about his pigs.', 'The HOA sent me a violation notice for my trailer.', 'I called the county about the drainage and the HOA sent me a letter.', 'Can I report the HOA to the county?', 'The HOA says I need a county permit for my shed.', 'I called the city and they told me the HOA owns the road.']) assert.ok(!reportedToCounty(x), x);
for (const x of ['The HOA fined me for my old truck.', 'My old HOA was better than this one.']) assert.ok(!hoaGone(x), x);

const v = { office: 'the county code enforcement office', about: 'the number of cars and equipment trailers', often: 'about once a month', clean: true, exHoa: true, name: 'Ana', home: '12 Elm St', today: '2026-12-23' };
const l = countyLetter(v);
assert.match(l, /To the county code enforcement office/);
assert.match(l, /January 6, 2027/);
assert.match(l, /not asking who did/);
assert.doesNotMatch(l, /undefined|Board of Directors|FretGone|HOA|harass/i);
assert.doesNotMatch(countyLetter({}), /undefined|\s\./);
assert.match(noticedHomesNote(v), /two separate steps/);
assert.doesNotMatch(noticedHomesNote({ ...v, exHoa: false }), /association/);
assert.ok(countySteps({ exHoa: true }).some((s) => /recorded rules ended/.test(s.title)));
assert.ok(!countySteps({}).some((s) => /recorded rules ended/.test(s.title)));
console.log('county complaints ok');
