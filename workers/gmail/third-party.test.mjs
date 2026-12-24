import assert from 'node:assert/strict';
import { PARTIES, thirdPartyLetter } from './third-party.mjs';

for (const party of Object.keys(PARTIES)) {
  const full = thirdPartyLetter({ party, home: '12 Elm St, Unit 4', name: 'Ana Reyes', what: 'Water stains appeared on the ceiling.', to: 'Sam Lee' });
  const empty = thirdPartyLetter({ party });
  for (const l of [full, empty]) {
    assert.ok(l.subject && l.body.length > 80, party);
    // 不引法条、不提后果、不提牌子。
    assert.doesNotMatch(l.subject + l.body, /fretgone|willinglink|§|statute|court|lawyer|attorney|penalt|undefined|null|\[|\]/i, party);
  }
  assert.match(full.body, /Dear Sam Lee,[\s\S]*12 Elm St[\s\S]*Water stains[\s\S]*Ana Reyes/);
}
assert.match(thirdPartyLetter({ party: 'nobody' }).body, /I rent my home/);
console.log('third-party ok');
