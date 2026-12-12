import assert from 'node:assert/strict';
import { dispatchOffEmail, featureOn, parseSettingChange, settingChangedEmail } from './self-serve.mjs';

assert.deepEqual(parseSettingChange('OFF'), { kind: 'off' });
assert.deepEqual(parseSettingChange('Turn it off please'), { kind: 'off' });
assert.deepEqual(parseSettingChange('ON'), { kind: 'on' });
assert.deepEqual(parseSettingChange('LIMIT 3,000'), { kind: 'limit', amount: 3000 });
assert.deepEqual(parseSettingChange('cap to $2500'), { kind: 'limit', amount: 2500 });
assert.equal(parseSettingChange('Could we get a monthly repair bill?'), null);
assert.equal(parseSettingChange('Only weekdays'), null);

const plan = { community: 'Bay Vista' };
const off = settingChangedEmail('ab12cd34', { kind: 'off' }, 'Dana Lee', plan);
assert.match(off.subject, /Emergency repairs turned off \[FG-EP-ab12cd34\]/);
assert.match(off.body, /^Emergency repairs are turned off for Bay Vista\..*\n\nChanged by Dana Lee\.\nReply ON to turn them back on\./);
assert.match(settingChangedEmail('x', { kind: 'limit', amount: 3000 }, 'Dana', plan).body, /now \$3,000/);
assert.match(dispatchOffEmail('ab12cd34', plan).body, /Your report was not sent to any repair company\./);

// 开关：没设过用默认值，设过用设的
{
  const rows = new Map();
  const sql = (s, ...v) => Promise.resolve(rows.has(v.join('|')) ? [{ enabled: rows.get(v.join('|')) }] : []);
  assert.equal(await featureOn(sql, 'ab12cd34', 'emergency_dispatch'), true);
  rows.set('ab12cd34|emergency_dispatch', false);
  assert.equal(await featureOn(sql, 'ab12cd34', 'emergency_dispatch'), false);
  assert.equal(await featureOn(sql, 'ab12cd34', 'someNewFeature'), false);
}
console.log('self-serve tests passed');
