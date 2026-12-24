import assert from 'node:assert/strict';
import { forBoard } from './for-board.mjs';

// 线上和生帖里真出现过的几句。
for (const q of [
  'In Ohio, what practical steps or legal arguments do I have?',
  'Can my South Carolina condo HOA legally impose a $50-per-week fine for pets under a no-pet rule, and how can I lawfully request an accommodation for my dog and cat as assistance animals?',
  'What should I do if I haven’t received the governing documents?',
  'In Texas, what is the best way to handle a neighbor in a condominium who repeatedly plays very loud music late at night?',
  'Should I contact the HOA, call police each time, or take another step?',
  'What are you asking about?',
]) assert.equal(forBoard(q), '', q);
for (const q of [
  'Does the deed restriction prohibiting wood decks also prohibit a composite deck?',
  'Do I have to remove the flag before the hearing?',
  'Can I install a fence along the back line?',
  'Who is responsible for snow removal on the shared driveway?',
  'What does the association need from me to register my pet?',
]) assert.equal(forBoard(q), q, q);
assert.equal(forBoard('Is a composite deck prohibited?\nIn Ohio, what legal arguments do I have?'), 'Is a composite deck prohibited?');
// 讲经过的栏位只动问句。
assert.equal(forBoard('My HOA has not fixed the roof. Should I call a lawyer?', { onlyAsked: true }), 'My HOA has not fixed the roof.');
console.log('ok: for-board');
