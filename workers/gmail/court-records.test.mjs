import assert from 'node:assert/strict';
import { addBusinessDays, buildCaliforniaPacket, courtRecordsReference, isCaliforniaCourtRecords, parseCourtRecordsBody } from './court-records.mjs';

const subject = 'Court-backed HOA records request — California [FG-CR-ab12cd34]';
assert.equal(courtRecordsReference(subject), 'ab12cd34');
assert.equal(isCaliforniaCourtRecords(subject, ''), true);
assert.equal(isCaliforniaCourtRecords('Court-backed HOA records request — Texas [FG-CR-ab12cd34]', 'Texas process'), false);
assert.equal(isCaliforniaCourtRecords('Re: hello', 'California'), false);
assert.equal(isCaliforniaCourtRecords('Re: Your California records packet [FG-CR-ab12cd34]', 'California'), false);
assert.equal(isCaliforniaCourtRecords('Re: Court-backed HOA records request — California [FG-CR-ab12cd34]', 'California'), false);

const body = 'Hello FretGone,\n\nRecords I want (one per line):\n- Roof repair contract 2025\n- Invoices for unit 12 subfloor\n\nHOA name: Maple Court HOA\nDate I first asked the HOA in writing (if I already did): 2026-10-01\n\nCalifornia process:\n...';
const parsed = parseCourtRecordsBody(body);
assert.deepEqual(parsed.records, ['Roof repair contract 2025', 'Invoices for unit 12 subfloor']);
assert.equal(parsed.hoaName, 'Maple Court HOA');
assert.equal(parsed.firstAsked, '2026-10-01');

const empty = parseCourtRecordsBody('Records I want (one per line):\n- \n- \n\nHOA name: \nDate I first asked the HOA in writing (if I already did): ');
assert.deepEqual(empty.records, []);
assert.equal(empty.hoaName, '');

// 2026-12-09 是周三，加 10 个工作日 = 12-23（周三）
assert.equal(addBusinessDays(new Date('2026-12-09T12:00:00Z'), 10).toISOString().slice(0, 10), '2026-12-23');

const packet = buildCaliforniaPacket(parsed, new Date('2026-12-09T12:00:00Z'));
assert.match(packet, /Maple Court HOA/);
assert.match(packet, /- Roof repair contract 2025/);
assert.match(packet, /2026-12-23/);
assert.match(packet, /sc107\.pdf/);
assert.match(packet, /2026-10-01/);
assert.doesNotMatch(buildCaliforniaPacket(empty), /undefined/);
console.log('court-records tests passed');
