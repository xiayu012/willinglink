import assert from 'node:assert/strict';
import { boardConductLetter } from './board-conduct.mjs';

const blank = boardConductLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors\n\nI am writing to the whole board about the conduct of a member of the board, who has treated me in a way I ask the board to look at\./);
assert.match(blank, /1\. Tell me in writing, by 2027-01-01, whether a member of the board was acting with the authority of the board\./);
assert.doesNotMatch(blank, /What happened:|When:/);

const full = boardConductLetter({ kind: 'singled', who: 'the president, Dale Wirth.', what: 'He photographs my yard every week and has sent me four violation letters no one else gets', when: 'since September', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /about the conduct of the president, Dale Wirth, who has singled me out or retaliated against me\./);
assert.match(full, /What happened: He photographs my yard every week[^\n]*no one else gets\.\nWhen: since September\./);
assert.match(full, /whether the president, Dale Wirth was acting with the authority of the board/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(boardConductLetter({ kind: 'alone', director: true }), /to the whole board, as a fellow director, about[\s\S]*without a decision of the board/);
{
  const { boardConductLetter } = await import('./board-conduct.mjs');
  assert.match(boardConductLetter({ who: 'the president' }), /liability insurance[\s\S]*collect signatures/);
}
// 18df650：董事写的，不拿“发给全体业主”收尾；人名只留人
{
  const l = boardConductLetter({ kind: 'threat', director: true, who: "The President of the Board, with the property manager's part in refusing my agenda items", what: 'x' });
  assert.match(l, /complained, from the President of the Board\.\n[\s\S]*whether the President of the Board was acting with/);
  assert.match(l, /raise this at the next open board meeting/);
  assert.doesNotMatch(l, /share this letter with the other owners/);
}
console.log('board-conduct tests passed');
{
  const l = boardConductLetter({ kind: 'threat', state: 'Florida' });
  assert.match(l, /718\.1224/);
  assert.match(l, /quote the exact words/);
  assert.doesNotMatch(boardConductLetter({ kind: 'alone', state: 'Florida' }), /718\.1224/);
}
{
  const l = boardConductLetter({ kind: 'threat', who: 'the management company', what: 'They say they will sue me over a review' });
  assert.match(l, /from the management company/);
  assert.match(l, /whether the board decided on this/);
  assert.match(boardConductLetter({ kind: 'threat', who: 'the president, Dale Wirth' }), /was acting with the authority/);
}
{
  const l = boardConductLetter({ kind: 'orders', who: 'the president' });
  assert.match(l, /who may give us instructions/);
  assert.doesNotMatch(l, /I am writing to the whole board/);
}

// 2026-12-22：说了不是公寓（联排、独栋）就不带公寓专属的法条段
{
  const base = { kind: 'singled', who: 'a director', what: 'He singled us out.', state: 'Florida' };
  const assert2 = (await import('node:assert/strict')).default;
  assert2.match(boardConductLetter(base), /If this is a condominium/);
  assert2.doesNotMatch(boardConductLetter({ ...base, notCondo: true }), /If this is a condominium/);
}
