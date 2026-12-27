// 排队跑法的几条安全条件。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const code = `
import assert from "node:assert/strict";
import { checked, record, scrubber } from "./scripts/stand-in/worker.ts";
import { accountEmail, cliEnv, cliModel, mask, standIn } from "./scripts/stand-in/model.ts";
import { ENGINE_MODEL, HELPER_MODEL } from "./lib/fretgone/brain/engine.ts";
import { fatal } from "./scripts/stand-in/run.ts";
// 替身的型号必须跟网站同一代。
for (const m of [ENGINE_MODEL, HELPER_MODEL]) assert.equal("anthropic/" + cliModel(standIn(m)), m.replace(".", "-"));
const job = { id: "1", post_id: null, says: ["hi"], conversation: "a-1", region: "IA" };
assert.equal(checked(job).says.length, 1);
for (const bad of [{ region: "Iowa" }, { conversation: "../x" }, { post_id: "a b" }, { says: [] }, { says: [{ cmd: 1 }] }, { says: "rm" }]) assert.throws(() => checked({ ...job, ...bad }));
const clean = scrubber(["sk-secret-123456"], ["/home/me/repo"]);
assert.deepEqual(clean({ a: ["sk-secret-123456 at /home/me/repo/x"] }), { a: ["[hidden] at [hidden]/x"] });
assert.deepEqual(Object.keys(cliEnv({ PATH: "p", ANTHROPIC_API_KEY: "k", POSTGRES_URL: "u", MY_KEY: "v", STAND_IN_ENV_KEYS: "MY_KEY" })), ["PATH"]);
assert.ok(fatal("claude 1 Not logged in · Please run /login") && !fatal("turn failed"));
assert.deepEqual(record("s", { calls: [{ name: "find_lever", arguments: { want: "w" } }], lines: [{ t: "done", text: "r" }] }).wanted, [{ want: "w" }]);
const e = "jdoeroe99@example.com";
assert.equal(mask("Sincerely,\\nJdoe Roe (jdoeroe99@example.com)", "jdoe.roe99@example.com").includes("Roe"), false);
assert.equal(mask("Sincerely,\\nDoe Roe, " + e, e).includes("Roe"), false);
assert.equal(mask("The Board must answer in writing.", e), "The Board must answer in writing.");
void (async () => {
  assert.equal(await accountEmail(async () => '{"email":"' + e + '"}'), e);
  assert.equal(await accountEmail(async (_p, m) => (m ? e : "{}")), e);
  await assert.rejects(accountEmail(async () => "I can't say"));
  console.log("ok queue rules");
})();
`;
const { writeFileSync, rmSync } = await import('node:fs');
const file = new URL('../.stand-in-queue-check.ts', import.meta.url);
writeFileSync(file, code);
try { process.stdout.write(execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(file)], { cwd: new URL('..', import.meta.url), encoding: 'utf8' })); } finally { rmSync(file); }
