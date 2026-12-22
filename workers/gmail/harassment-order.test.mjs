import assert from 'node:assert/strict';
import { ASKS, harassmentStatement, orderFor } from './harassment-order.mjs';
import { HARASSMENT_ORDERS } from './harassment-order-states.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const l = harassmentStatement({ state: 'California', other: 'Pat Doe', relation: 'HOA president who lives four houses down', incidents: 'On May 6 Pat said her daughter would swerve into my son next time', fear: 'I no longer let the children play outside', police: 'Report 23-100, May 6', asks: ['contact', 'family'], name: 'A. Reed' });
assert.match(l, /civil harassment restraining order[\s\S]*Pat Doe[\s\S]*swerve into my son next time\.[\s\S]*Report 23-100[\s\S]*1\. Not contact me[\s\S]*2\. Not contact or come near/);
assert.doesNotMatch(l, /§|\.\.|\[|undefined|FretGone|lawyer/);
// 没读到法条的地方照样能写；没填的整句省掉。
const bare = harassmentStatement({ state: 'New York', incidents: 'He pounds on my door at night' });
assert.equal(orderFor('New York'), null);
assert.match(bare, /court order to stop threats/);
assert.doesNotMatch(bare, /Police|undefined|saw or heard|\.\./);
assert.ok(bare.includes(ASKS.contact) && bare.includes(ASKS.away));
// 表里的州和 56 辖区扫查记录必须一致。
const sweep = SWEEPS.find((s) => s.topic.startsWith('没有家庭关系的人'));
for (const j of JURISDICTIONS) assert.equal(!!HARASSMENT_ORDERS[j], !!sweep.where[j].has, j);
console.log('harassment-order tests passed');
