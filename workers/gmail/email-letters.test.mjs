// 一封邮件里有两封信（2026-12-28）：都列出来，各接各的案号，新写的那封不沿用别人的。
import assert from 'node:assert/strict';
import { askTheBrain, letterHeads, priorFor } from './email-ai.mjs';

const heads = letterHeads('Hi.\n\n----- Your letter -----\nSubject: Gate [FG-ES-w3k4rcw4]\nCc: contact@fretgone.com\n\nDear Board,\nHi.\n\n----- Your letter -----\nSubject: Roof claim\n\nDear Claims Manager,\nHi.');
assert.deepEqual(heads, [{ subject: 'Gate', tag: '[FG-ES-w3k4rcw4]' }, { subject: 'Roof claim', tag: '' }]);
assert.equal(priorFor({ subject: 'gate' }, heads, 2).tag, '[FG-ES-w3k4rcw4]');
assert.equal(priorFor({ subject: 'Pool' }, heads), undefined);
assert.equal(priorFor({ subject: 'Gate, again' }, heads.slice(0, 1)).subject, 'Gate');
assert.equal(priorFor({ subject: 'Gate, again' }, heads.slice(0, 1), 2), undefined);

const gate = { subject: 'Gate', body: 'Dear Board,\nHi.', watch: true }, roof = { subject: 'Roof claim', body: 'Dear Claims Manager,\nHi.', watch: 'remind' };
const go = async (done) => (await askTheBrain({ text: 'x', prior: heads.slice(0, 1), waits: [0], request: async () => new Response(JSON.stringify({ t: 'done', text: 'Here.', ...done })) })).letters;
const both = await go({ own: roof, owns: [gate, roof] });
assert.equal(both.length, 2);
assert.match(both[0], /Subject: Gate \[FG-ES-w3k4rcw4\]\nCc: contact@fretgone\.com/);
assert.ok(!/FG-ES|fretgone/.test(both[1]), both[1]);
assert.equal((await go({ own: gate })).length, 1);
console.log('ok: email letters');
