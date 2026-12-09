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

// 个案往下推
import { caseDeadlines, californiaToday, filingEmail, finalNoticeEmail, parseCaseReply } from './court-records.mjs';
assert.equal(californiaToday(new Date('2026-12-10T05:00:00Z')), '2026-12-09');
assert.deepEqual(parseCaseReply('SENT', '2026-12-09'), { kind: 'sent', date: '2026-12-09' });
assert.deepEqual(parseCaseReply('\n sent 2026-12-01\nthanks', '2026-12-09'), { kind: 'sent', date: '2026-12-01' });
assert.deepEqual(parseCaseReply('Sent 12/3', '2026-12-09'), { kind: 'sent', date: '2026-12-03' });
assert.deepEqual(parseCaseReply('SENT 2026-12-20', '2026-12-09'), { kind: 'bad_date' });
assert.deepEqual(parseCaseReply('SENT 2026-02-30', '2026-12-09'), { kind: 'bad_date' });
assert.deepEqual(parseCaseReply('Got them, thanks', '2026-12-09'), { kind: 'got' });
assert.equal(parseCaseReply('The HOA said they will send it next week', '2026-12-09'), null);
assert.equal(parseCaseReply('sentence about nothing', '2026-12-09'), null);
assert.deepEqual(caseDeadlines('2026-12-09'), { due10: '2026-12-23', due30: '2027-01-08' });
const c = { hoa_name: 'Oak HOA', records: ['Invoices'], request_sent_on: '2026-12-09', due10: '2026-12-23', final_sent_on: '2026-12-24', final_due: '2027-01-03' };
const fin = finalNoticeEmail('ab12cd34', c, '2026-12-24');
assert.equal(fin.finalDue, '2027-01-03');
assert.match(fin.body, /requested in writing on 2026-12-09/);
assert.match(fin.subject, /\[FG-CR-ab12cd34\]/);
const fil = filingEmail('ab12cd34', c);
assert.match(fil.body, /dated 2026-12-09 and 2026-12-24/);
assert.match(fil.body, /- Invoices/);
console.log('court-records case tests passed');
