import assert from 'node:assert/strict';
import { parted, sourceText } from './route-english.mjs';

const r = { source: 'post:1', steps: '业主→董事会：要账本；然后：给\n业主→法院：起诉', ends_when: '账本交出。' };
assert.equal(sourceText(r), `${r.steps}\nDONE: 账本交出。`);
const good = 'Owner to board: ask for the books; then: given\nOwner to court: file a case\nDONE: the books are handed over.';
assert.deepEqual(parted(r, good), { steps: 'Owner to board: ask for the books; then: given\nOwner to court: file a case', ends_when: 'the books are handed over.' });
assert.equal(parted(r, good.replace('\nOwner to court: file a case', '')), undefined, '少一行，条号会对错行');
assert.equal(parted(r, good.replace('books are', '账本 are')), undefined);
assert.equal(parted(r, good.replace('DONE: ', '')), undefined);
assert.equal(parted(r, undefined), undefined);
assert.deepEqual(parted({ source: 'note:1', steps: '先问日期', ends_when: '' }, 'Ask for the\ndate first'), { steps: 'Ask for the date first', ends_when: '' });
console.log('route-english ok');
