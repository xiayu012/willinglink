import assert from 'node:assert/strict';
import { boardDuesNoticeLetter } from './board-dues-notice.mjs';

const blank = boardDuesNoticeLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§|lien|attorney|lawyer|foreclos|lawsuit/i);
assert.match(blank, /^Dear owner,/);
assert.match(blank, /Our records show unpaid assessments\./);
assert.match(blank, /Please pay by December 31, 2026, or write to us by then/);

const full = boardDuesNoticeLetter({ owner: 'Mr. Lee', unit: 'Unit 5', amount: '1800', period: 'the last twelve months', howToPay: 'by check to the HOA office or through the portal', hoaName: 'Oak HOA', name: 'Ana Ruiz', role: 'Treasurer', contact: 'treasurer@oak.org', today: '2026-12-17' });
assert.match(full, /^Dear Mr\. Lee,/);
assert.match(full, /from the board of Oak HOA\. Our records show \$1,800 in unpaid assessments for the last twelve months\./);
assert.match(full, /Please pay by December 31, 2026: by check to the HOA office or through the portal, or write to us/);
assert.match(full, /You can reach us at treasurer@oak\.org\./);
assert.match(full, /\n\nAna Ruiz, Treasurer$/);
assert.doesNotMatch(full, /\.\./);
assert.match(boardDuesNoticeLetter({ unit: 'Unit 5', today: '2026-12-17' }), /^To the owner of Unit 5,/);
assert.match(boardDuesNoticeLetter({ owner: 'the Changs', amount: '$180 each', period: 'October and November', today: '2026-12-21' }), /^To the Changs,[\s\S]*unpaid assessments for October and November: \$180 each\./);
console.log('board-dues-notice tests passed');
