import assert from 'node:assert/strict';
import { KINDS, everyHomeNote } from './every-home.mjs';

for (const kind of Object.keys(KINDS)) {
  const full = everyHomeNote({ kind, about: 'the letter about noise', what: 'My truck warms up for five minutes at 6 a.m.', done: 'I turned it around.', open: 'Who wrote the letter.', ask: 'Knock if it still bothers you.', name: 'Ana Reyes', home: 'Unit 4' });
  const empty = everyHomeNote({ kind });
  for (const l of [full, empty]) {
    assert.ok(l.subject && l.body.length > 80, kind);
    assert.doesNotMatch(l.subject + l.body, /fretgone|willinglink|§|statute|lawyer|attorney|undefined|null|\[|\]/i, kind);
    assert.match(l.body, /If anything here is wrong/);
  }
  assert.match(full.body, /My truck[\s\S]*What I have done:[\s\S]*What I do not know yet:[\s\S]*What I am asking:[\s\S]*Ana Reyes\nUnit 4/);
  assert.doesNotMatch(empty.body, /What I have done|What I am asking/);
}
console.log('every-home ok');
