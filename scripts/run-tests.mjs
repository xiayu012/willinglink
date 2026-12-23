// 收信程序和信件的全部测试，一次跑 3 个（2026-12-21：原来一个接一个，每次要等很久）。
// 新测试往下面的名单里加一行。有一项没过就整体不过，并打出它的输出。
import { spawn } from 'node:child_process';
import os from 'node:os';

const TESTS = [
  'scripts/paid-batch.test.mjs',
  'scripts/live-pick.test.mjs',
  'workers/gmail/corrections.test.mjs',
  'scripts/watch-chats.test.mjs',
  'workers/gmail/state-office.test.mjs',
  'workers/gmail/virginia-records.test.mjs',
  'workers/gmail/law-sweeps.test.mjs',
  'workers/gmail/entry-request.test.mjs',
  'workers/gmail/board-proposal.test.mjs',
  'workers/gmail/read-files.test.mjs',
  'workers/gmail/model-cost.test.mjs',
  'workers/gmail/records-request.test.mjs',
  'workers/gmail/dates.test.mjs',
  'workers/gmail/contractor-letter.test.mjs',
  'workers/gmail/dockerfile.test.mjs',
  'workers/gmail/people.test.mjs',
  'workers/gmail/owner-powers.test.mjs',
  'workers/gmail/reply.test.mjs',
  'workers/gmail/sender-names.test.mjs',
  'workers/gmail/gmail-send.test.mjs',
  'workers/gmail/apps-script.test.mjs',
  'workers/gmail/apps-script-source.test.mjs',
  'workers/gmail/fine-dispute.test.mjs',
  'workers/gmail/special-meeting.test.mjs',
  'workers/gmail/election-votes.test.mjs',
  'workers/gmail/account-dispute.test.mjs',
  'workers/gmail/late-fee-limits.test.mjs',
  'workers/gmail/insured-loss.test.mjs',
  'workers/gmail/buyer-assessment.test.mjs',
  'workers/gmail/rules-recorded.test.mjs',
  'workers/gmail/good-standing.test.mjs',
  'workers/gmail/security-camera.test.mjs',
  'workers/gmail/work-vehicle.test.mjs',
  'workers/gmail/contest-lien.test.mjs',
  'workers/gmail/presuit-offer.test.mjs',
  'workers/gmail/public-records.test.mjs',
  'workers/gmail/records-reply.test.mjs',
  'scripts/client-bundle.test.mjs',
  'workers/gmail/received-records.test.mjs',
  'workers/gmail/report-hazard.test.mjs',
  'workers/gmail/emergency-repair.test.mjs',
  'workers/gmail/emergency-photos.test.mjs',
  'workers/gmail/emergency-photos-9.test.mjs',
  'workers/gmail/ai-call.test.mjs',
  'workers/gmail/follow-up.test.mjs',
  'workers/gmail/ev-charger.test.mjs',
  'workers/gmail/repair.test.mjs',
  'workers/gmail/neighbor-leak.test.mjs',
  'workers/gmail/water-start.test.mjs',
  'workers/gmail/neighbor-rules.test.mjs',
  'workers/gmail/resale-docs.test.mjs',
  'workers/gmail/change-request.test.mjs',
  'workers/gmail/angry-owner.test.mjs',
  'workers/gmail/before-you-buy.test.mjs',
  'workers/gmail/conflict-notice.test.mjs',
  'workers/gmail/rental-request.test.mjs',
  'workers/gmail/assessment-increase.test.mjs',
  'workers/gmail/tow-notice.test.mjs',
  'workers/gmail/management-company.test.mjs',
  'workers/gmail/authority-request.test.mjs',
  'workers/gmail/escalation.test.mjs',
  'workers/gmail/group-tally.test.mjs',
  'workers/gmail/matter-link.test.mjs',
  'workers/gmail/open-meetings.test.mjs',
  'workers/gmail/unauthorized-work.test.mjs',
  'workers/gmail/reserve-study.test.mjs',
  'workers/gmail/board-election.test.mjs',
  'workers/gmail/group-action.test.mjs',
  'workers/gmail/developer-turnover.test.mjs',
  'workers/gmail/equal-enforcement.test.mjs',
  'workers/gmail/street-parking.test.mjs',
  'workers/gmail/street-authority.test.mjs',
  'workers/gmail/fine-cap.test.mjs',
  'workers/gmail/access-cutoff.test.mjs',
  'workers/gmail/project-oversight.test.mjs',
  'workers/gmail/rules-vote.test.mjs',
  'workers/gmail/board-dues-notice.test.mjs',
  'workers/gmail/board-violation-notice.test.mjs',
  'workers/gmail/violation-case.test.mjs',
  'workers/gmail/special-assessment.test.mjs',
  'workers/gmail/board-consent.test.mjs',
  'workers/gmail/owner-survey.test.mjs',
  'workers/gmail/who-handles.test.mjs',
  'workers/gmail/dues.test.mjs',
  'workers/gmail/unanswered-mail.test.mjs',
  'workers/gmail/harassment-order.test.mjs',
  'workers/gmail/urgent-stop.test.mjs',
  'workers/gmail/court-ch100.test.mjs',
  'workers/gmail/harassment-pdf.test.mjs',
  'workers/gmail/court-date.test.mjs',
  'workers/gmail/court-trip.test.mjs',
  'workers/gmail/no-board-meeting.test.mjs',
  'workers/gmail/self-serve.test.mjs',
  'workers/gmail/feature-pipeline.test.mjs',
  'workers/gmail/dropoff.test.mjs',
  'workers/gmail/intake.test.mjs',
  'workers/gmail/brain.test.mjs',
  'workers/gmail/names.test.mjs',
  'workers/gmail/email-ai.test.mjs',
  'workers/gmail/memory.test.mjs',
];

const AT_ONCE = Math.min(3, os.availableParallelism());
const run = (file) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [file], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('error', (e) => resolve({ file, code: 1, out: String(e) }));
    child.on('close', (code) => resolve({ file, code: code ?? 1, out }));
  });
const queue = [...TESTS];
const failed = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let file = queue.shift(); file; file = queue.shift()) {
    const r = await run(file);
    if (r.code) {
      failed.push(file);
      console.error(`\nFAILED ${file}\n${r.out}`);
    }
  }
}));
console.log(failed.length ? `${failed.length} of ${TESTS.length} test files failed: ${failed.join(', ')}` : `all ${TESTS.length} test files passed`);
process.exitCode = failed.length ? 1 : 0;
