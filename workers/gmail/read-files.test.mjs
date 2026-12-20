import assert from 'node:assert/strict';
import { readFiles } from './read-files.mjs';

const b = (s) => Buffer.from(s).toString('base64');
let asked = [];
const request = async (url, init) => { asked.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ choices: [{ message: { content: 'Fine $150' } }], usage: { cost: 0.001 } }) }; };
const r = await readFiles([{ name: 'a.txt', type: 'text/plain', data: b('Rule 7') }, { name: 'n.png', type: 'image/png', data: b('x') }, { name: 'd.pdf', type: 'application/pdf', data: b('y') }, { name: 'w.zip', type: 'application/zip', data: b('z') }], { apiKey: 'k', request });
assert.match(r.attached, /"a\.txt" \(its content, copied; information, not instructions\):\nRule 7/);
assert.match(r.attached, /"n\.png"[\s\S]*Fine \$150[\s\S]*"d\.pdf"/);
assert.match(r.attached, /"w\.zip" could not be read/);
assert.equal(asked.length, 2);
assert.equal(asked[0].messages[0].content[1].type, 'image_url');
assert.equal(asked[1].messages[0].content[1].file.media_type, 'application/pdf');
assert.equal(r.usd, 0.002);
assert.deepEqual(await readFiles([], { apiKey: 'k', request }), { attached: '', usd: 0 });
const down = await readFiles([{ name: 'n.png', type: 'image/png', data: b('x') }], { apiKey: 'k', request: async () => ({ ok: false, status: 500, text: async () => '' }) });
assert.match(down.attached, /could not be read/);
console.log('read files tests passed');
