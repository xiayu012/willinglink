// 点发信链接时记案号（app/webmail-links.tsx）和接口放行的名字要对得上，改一边忘另一边就静悄悄记不上。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newEscalationRef, newOutsideRef } from '../workers/gmail/thread-tags.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const links = read('app/webmail-links.tsx');
const route = read('app/api/fretgone/event/route.ts');
assert.match(links, /flow: "letter_ref", step: "tap", ref/);
const rule = route.match(/letter_ref: \{ steps: new Set\(\["tap"\]\), ref: \/(.+?)\/ \}/);
assert.ok(rule, '接口没放行 letter_ref/tap');
for (const ref of [newEscalationRef(), newOutsideRef()]) assert.match(ref, new RegExp(rule[1]));
// “告诉我们一声”和三种打开邮箱的链接都要记
assert.equal(links.match(/noteTap\(\)\}/g)?.length, 1);
assert.equal(links.match(/[^e]tapped\(\)/g)?.length, 3);
console.log('letter-ref ok');
