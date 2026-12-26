import assert from 'node:assert/strict';
import { flaw } from '../matter-line.mjs';
import { source } from './owner-survey.mjs';

const tables = {
  owner_survey: [{ stage: 'closed', created_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T11:00:00Z', closed_at: '2026-12-08T10:00:00Z', shared_at: '2026-12-09T10:00:00Z' }],
  owner_survey_person: [{ homes: 12 }],
  owner_survey_answer: [{ choice: 2, by_board: false, at: '2026-12-02T10:00:00Z', comment: 'Ana says no' }, { choice: 0, by_board: true, at: '2026-12-03T10:00:00Z' }],
  case_event: [{ seen: 1 }],
};
const db = async (s) => tables[/fretgone\.(\w+)/.exec(s.join(' '))[1]] ?? [];
const names = async (ref) => (await source.read(db, ref)).map((s) => { assert.equal(flaw(s), '', JSON.stringify(s)); return `${s.who} ${s.did}`; });
assert.deepEqual(await names('abc'), ['board survey_drafted', 'board survey_sent', 'owner survey_answered', 'board answer_recorded', 'us survey_closed', 'board result_shared']);
// 按 OS: 案号读整条线时，截止那一步由 letter.mjs 出，这里不重复。
assert.ok(!(await names('OS:abc')).includes('us survey_closed'));
assert.ok(!JSON.stringify(await source.read(db, 'abc')).includes('Ana'));
assert.deepEqual(await source.read(async () => [], 'FG-NONE'), []);
console.log('ok: matter-line owner-survey');
