/**
 * Free, offline self-test for the visual-inspection business logic.
 * No model calls, no database, no network. Run:
 *   pnpm fretgone:inspection-selftest
 */
import assert from "node:assert/strict";

import {
  decisionQuestions,
  validateObjectiveDecision,
  validateDecisionAnswers,
} from "../lib/fretgone/inspection/assess";
import {
  composeInspectionResult,
  CONFIRM_THRESHOLD,
  POSSIBLE_THRESHOLD,
  questionsFor,
} from "../lib/fretgone/inspection/compose";
import {
  GUIDANCE_LABELS,
  extractLiveText,
  initialGuidanceState,
  isNearlyBlackFrame,
  normalizeGuidance,
  smoothGuidance,
} from "../lib/fretgone/inspection/guidance";

import {
  imageSha256,
  inspectionCacheKey,
  isAllowedImageMime,
  readImageDimensions,
} from "../lib/fretgone/inspection/image";
import {
  ANSWER_CHOICES,
  type AnswerChoice,
  type InspectionStandard,
  type TypedAnswer,
} from "../lib/fretgone/inspection/types";
import {
  ASSESSMENT_PROMPT_VERSION,
  buildAssessmentPrompt,
} from "../lib/fretgone/inspection/prompt";
import {
  enabledStandards,
  INSPECTION_STANDARDS,
  standardsVersionSignature,
} from "../lib/fretgone/inspection/registry";
import { createReportToken, isValidReportToken } from "../lib/fretgone/inspection/token";
import { readBoundedJson } from "../lib/fretgone/inspection/request";
import { INSPECTION_TOOL_DECLARATIONS, isAllowedInspectionToolName } from "../lib/fretgone/inspection/tools/registry";
import { signEvidence, verifyEvidenceReceipt } from "../lib/fretgone/inspection/tools/receipts";
import { decodeVin } from "../lib/fretgone/inspection/tools/nhtsa-vin";
import { extractGroundedSources } from "../lib/fretgone/inspection/tools/google-search";

let checks = 0;
const pendingChecks: Promise<void>[] = [];
function check(name: string, fn: () => void | Promise<void>) {
  const result = fn();
  if (result instanceof Promise) {
    pendingChecks.push(
      result.then(() => {
        checks += 1;
        console.log(`ok ${checks} - ${name}`);
      })
    );
    return;
  }
  checks += 1;
  console.log(`ok ${checks} - ${name}`);
}

const standards = enabledStandards();

function answersFor(
  overrides: Record<string, { choice: AnswerChoice; probability: number }>
): TypedAnswer[] {
  return questionsFor(standards).map((question) => {
    const override = overrides[question.id];
    return override
      ? { questionId: question.id, ...override, confidence: override.probability }
      : {
          questionId: question.id,
          choice: question.role === "usability" ? "yes" : "cannot_tell",
          probability: question.role === "usability" ? 0.95 : 0,
          confidence: question.role === "usability" ? 0.95 : 0,
        };
  });
}

function allFindingsNo(): Record<string, { choice: AnswerChoice; probability: number }> {
  const map: Record<string, { choice: AnswerChoice; probability: number }> = {};
  for (const question of questionsFor(standards)) {
    if (question.role === "finding") map[question.id] = { choice: "no", probability: 0.9 };
  }
  return map;
}

check("registry exposes exactly the three PCA standards and unique question ids", () => {
  assert.equal(INSPECTION_STANDARDS.length, 3);
  assert.deepEqual(
    INSPECTION_STANDARDS.map((standard) => standard.id),
    ["pca-p1", "pca-p14", "pca-p8"]
  );
  const ids = questionsFor(standards).map((question) => question.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const question of questionsFor(standards)) {
    for (const choice of question.choices) {
      assert.ok((ANSWER_CHOICES as readonly string[]).includes(choice));
    }
  }
});

check("counterexample 1: fresh evenly lit wall with ordinary roller texture is not a defect", () => {
  const result = composeInspectionResult(
    standards,
    answersFor({
      ...allFindingsNo(),
      "pca-p8.age-context": { choice: "new", probability: 0.8 },
    })
  );
  assert.equal(result.findings.length, 0);
  assert.match(result.summary, /did not show the visible conditions checked/);
  assert.match(result.summary, /not a pass\/fail determination/);
  assert.ok(!result.findings.some((finding) => /texture/i.test(finding.label)));
});

check("counterexample 2: existing weathered peel is reported as visible, with maintenance context", () => {
  const result = composeInspectionResult(
    standards,
    answersFor({
      ...allFindingsNo(),
      "pca-p1.breakdown": { choice: "yes", probability: 0.9 },
      "pca-p8.age-context": { choice: "existing", probability: 0.9 },
    })
  );
  const breakdown = result.findings.find((finding) => finding.label.includes("cracks"));
  assert.ok(breakdown, "visible peeling/cracking should be reported");
  assert.match(breakdown.detail, /cannot establish whether this is new work or existing paint/);
  assert.ok(
    result.context.some((line) => /Existing paint is not required to look newly painted/.test(line))
  );
  assert.ok(!/defect on new work/i.test(result.summary));
});

check("counterexample 3: dark/glare/out-of-focus photo returns insufficient evidence, not a pass", () => {
  const result = composeInspectionResult(
    standards,
    answersFor({
      "pca-p1.usability": { choice: "no", probability: 0.9 },
      "pca-p1.skips": { choice: "yes", probability: 0.9 },
    })
  );
  assert.equal(result.findings.length, 0);
  assert.match(result.summary, /not clear or close enough/);
  assert.ok(result.notAssessed.some((item) => /not usable/.test(item)));
  assert.match(result.summary, /not a pass\/fail determination/);
});

check("counterexample 4: adhesion/preparation are always reported as not assessed", () => {
  const result = composeInspectionResult(
    standards,
    answersFor({
      ...allFindingsNo(),
      "pca-p14.adhesion": { choice: "yes", probability: 0.99 },
      "pca-p14.prep-level": { choice: "yes", probability: 0.99 },
    })
  );
  assert.ok(result.notAssessed.some((item) => /Coating adhesion/.test(item)));
  assert.ok(result.notAssessed.some((item) => /preparation level/i.test(item)));
  assert.ok(!result.findings.some((finding) => finding.standardId === "pca-p14"));
});

check("low-confidence yes becomes a possible finding, never a confirmed defect", () => {
  const result = composeInspectionResult(
    standards,
    answersFor({
      ...allFindingsNo(),
      "pca-p1.runs": { choice: "yes", probability: 0.5 },
    })
  );
  const finding = result.findings.find((item) => item.label.includes("drips"));
  assert.ok(finding);
  assert.equal(finding.strength, "possible");
  assert.match(finding.detail, /does not clearly confirm/);
  assert.match(result.summary, /suggests one or more visible conditions/);
  assert.ok(0.5 >= POSSIBLE_THRESHOLD && 0.5 < CONFIRM_THRESHOLD);
});

check("cache key is stable, standard-order independent, and includes prompt/model", () => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const signatureA = standardsVersionSignature(standards);
  const signatureB = standardsVersionSignature([...standards].reverse());
  assert.equal(signatureA, signatureB);
  const base = {
    bytes,
    standardSignature: signatureA,
    promptVersion: ASSESSMENT_PROMPT_VERSION,
    model: "gemini-decision-1",
  };
  const first = inspectionCacheKey(base);
  assert.equal(first, inspectionCacheKey(base));
  assert.notEqual(
    first,
    inspectionCacheKey({ ...base, promptVersion: "other-prompt" })
  );
  assert.notEqual(first, inspectionCacheKey({ ...base, model: "other-model" }));
  assert.notEqual(first, inspectionCacheKey({ ...base, contextSignature: "rule and evidence" }));
  assert.equal(imageSha256(bytes).length, 64);
});

check("registered objective tools are a fixed allowlist with no arbitrary URL tool", () => {
  assert.deepEqual(INSPECTION_TOOL_DECLARATIONS.map((tool) => tool.name), [
    "decode_vehicle_vin", "search_reference_sources",
  ]);
  assert.equal(isAllowedInspectionToolName("decode_vehicle_vin"), true);
  assert.equal(isAllowedInspectionToolName("fetch_url"), false);
});

check("NHTSA tool rejects malformed VINs before network access", async () => {
  await assert.rejects(() => decodeVin("1HGCM82633A00"), /17 valid characters/);
  await assert.rejects(() => decodeVin("1HGCM82633A00I352"), /17 valid characters/);
});

check("Google grounding sources keep only unique HTTPS URLs from returned metadata", () => {
  const sources = extractGroundedSources([
    { web: { title: "Official", uri: "https://www.nhtsa.gov/" } },
    { web: { title: "Duplicate", uri: "https://www.nhtsa.gov/" } },
    { web: { title: "Insecure", uri: "http://example.gov/" } },
    { web: { title: "Malformed", uri: "not a URL" } },
  ]);
  assert.deepEqual(sources, [
    {
      title: "Official",
      url: "https://www.nhtsa.gov/",
      publisher: "www.nhtsa.gov",
    },
  ]);
});

check("tool evidence receipts verify and reject edits", () => {
  const evidence = {
    id: "test-evidence", kind: "nhtsa_vin" as const, title: "Test", summary: "manufacturer facts",
    facts: { "Model year": "2020" }, sources: [{ title: "NHTSA", url: "https://vpic.nhtsa.dot.gov/api/" }],
    queriedAt: "2026-12-05T00:00:00.000Z", limitations: ["Specifications do not establish use."],
  };
  const receipt = signEvidence(evidence, "test-secret");
  assert.equal(verifyEvidenceReceipt(receipt, "test-secret"), true);
  assert.equal(verifyEvidenceReceipt({ ...receipt, evidence: { ...evidence, facts: { ...evidence.facts, owner: "changed" } } }, "test-secret"), false);
  assert.equal(verifyEvidenceReceipt(receipt, "wrong-secret"), false);
});

check("objective decisions are typed and default to cannot determine when missing", () => {
  const questions = decisionQuestions(standards, "HOA rules prohibit commercial vehicles", []);
  assert.equal(questions.rule_comparison?.type, "choice");
  assert.equal(validateObjectiveDecision({}).choice, "cannot_determine");
  assert.equal(validateObjectiveDecision({ rule_comparison: { type: "choice", choice: "supports", confidence: 0.9, probabilities: { supports: 0.8 } } }).choice, "supports");
  assert.equal(validateObjectiveDecision({ rule_comparison: { type: "choice", choice: "made_up", confidence: 1, probabilities: { made_up: 1 } } }).choice, "cannot_determine");
});

check("Live guidance can ask for a VIN without accepting arbitrary output", () => {
  assert.equal(normalizeGuidance("Please show the VIN label"), "show_vin_label");
  assert.equal(normalizeGuidance("This is definitely a commercial vehicle"), null);
});

check("image dimension parser reads real PNG/JPEG headers and rejects junk", () => {
  const png = new Uint8Array(24);
  png.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  png.set([0, 0, 0, 13], 8);
  png.set([73, 72, 68, 82], 12); // IHDR
  png[19] = 160; // width 160 since bytes 16..19
  png[23] = 120; // height 120 since bytes 20..23
  assert.deepEqual(readImageDimensions(png, "image/png"), {
    width: 160,
    height: 120,
  });

  const jpeg = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x78, 0x00, 0xa0,
  ]);
  assert.deepEqual(readImageDimensions(jpeg, "image/jpeg"), {
    width: 160,
    height: 120,
  });

  assert.equal(readImageDimensions(new Uint8Array([1, 2, 3]), "image/png"), null);
  assert.equal(
    readImageDimensions(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), "image/jpeg"),
    null
  );
});

check("input MIME allowlist accepts only the three camera formats", () => {
  assert.ok(isAllowedImageMime("image/jpeg"));
  assert.ok(isAllowedImageMime("image/png"));
  assert.ok(isAllowedImageMime("image/webp"));
  assert.ok(!isAllowedImageMime("image/gif"));
  assert.ok(!isAllowedImageMime("image/svg+xml"));
  assert.ok(!isAllowedImageMime("text/plain"));
});

check("report tokens are opaque, valid, and reject tampering", () => {
  const token = createReportToken();
  assert.equal(token.length, 43);
  assert.ok(isValidReportToken(token));
  assert.ok(!isValidReportToken(token.slice(0, -1)));
  assert.ok(!isValidReportToken("../../../etc/passwd"));
});

check("guidance allowlist rejects workmanship conclusions and unknown text", () => {
  assert.equal(normalizeGuidance("Move closer, please"), "closer");
  assert.equal(isNearlyBlackFrame(new Uint8ClampedArray([9, 9, 9, 255])), true);
  assert.equal(isNearlyBlackFrame(new Uint8ClampedArray([80, 9, 9, 255])), false);
  assert.equal(normalizeGuidance("Glare on the left"), "glare");
  assert.equal(normalizeGuidance("The work is a pass"), null);
  assert.equal(normalizeGuidance("Coating adhesion looks weak"), null);
  assert.equal(normalizeGuidance("The surface is defective"), null);
  assert.equal(normalizeGuidance("P14 Level 2 looks fine"), null);
  assert.equal(normalizeGuidance("Tell me a joke"), null);
  assert.ok(GUIDANCE_LABELS.closer.length > 0);
});

check("Live audio output is consumed only through its text transcription", () => {
  assert.equal(
    extractLiveText({ serverContent: { outputTranscription: { text: "Looks good." } } }),
    "Looks good."
  );
  assert.equal(
    extractLiveText({ serverContent: { modelTurn: { parts: [{ text: "Move closer" }] } } }),
    "Move closer"
  );
});

check("guidance has hold time and cooldown so cues do not flicker", () => {
  let state = initialGuidanceState(0);
  let step = smoothGuidance(state, "move closer", 0);
  assert.equal(step.cue, null, "first sighting becomes a candidate only");
  state = step.state;
  step = smoothGuidance(state, "move closer", 1000);
  assert.equal(step.cue, null, "still inside hold time");
  state = step.state;
  step = smoothGuidance(state, "move closer", 1300);
  assert.equal(step.cue, "closer");
  state = step.state;

  step = smoothGuidance(state, "glare", 1400);
  assert.equal(step.cue, null);
  state = step.state;
  step = smoothGuidance(state, "glare", 2700);
  assert.equal(step.cue, null, "cooldown since last shown cue not elapsed");
  state = step.state;
  step = smoothGuidance(state, "glare", 3600);
  assert.equal(step.cue, "glare");
});

check("unknown guidance interrupts the hold interval for a cue", () => {
  let state = initialGuidanceState(0);
  state = smoothGuidance(state, "move closer", 0).state;
  state = smoothGuidance(state, "", 700).state;
  state = smoothGuidance(state, "move closer", 900).state;
  const step = smoothGuidance(state, "move closer", 2000);
  assert.equal(step.cue, null, "the interrupted candidate must restart its hold");
});

check("Decisions API questions use fixed choices and reject unknown answers", () => {
  const questions = decisionQuestions(standards);
  assert.equal(questions["pca-p1__skips"]?.type, "choice");
  assert.ok(questions["pca-p1__skips"]?.criteria.cannot_tell);
  assert.ok(questions["pca-p1__skips"]?.criteria.not_applicable);
  assert.ok(Object.keys(questions).every((id) => /^[A-Za-z0-9_-]{1,64}$/.test(id)));
  const answers = validateDecisionAnswers(
    {
      "pca-p1__skips": {
        type: "choice",
        choice: "yes",
        probabilities: { yes: 0.91 },
        confidence: 0.88,
      },
      "made-up": {
        type: "choice",
        choice: "yes",
        probabilities: { yes: 0.99 },
        confidence: 0.99,
      },
      "pca-p1__runs": {
        type: "choice",
        choice: "new",
        probabilities: { new: 0.9 },
        confidence: 0.9,
      },
    },
    standards
  );
  assert.equal(answers.length, questionsFor(standards).length);
  const skips = answers.find((answer) => answer.questionId === "pca-p1.skips");
  assert.equal(skips?.probability, 0.91);
  assert.equal(skips?.confidence, 0.88);
  assert.equal(skips?.choice, "yes");
  const runs = answers.find((answer) => answer.questionId === "pca-p1.runs");
  assert.equal(runs?.choice, "cannot_tell", "invalid choice is not accepted");
  assert.ok(!answers.some((answer) => answer.questionId === "made-up"));
});

check("prompt/schema carry the fixed questions and forbid pass/fail conclusions", () => {
  const prompt = buildAssessmentPrompt(standards);
  for (const question of questionsFor(standards)) {
    assert.ok(prompt.includes(question.id));
  }
  assert.match(prompt, /Do not decide whether work passes or fails/);
  assert.match(prompt, /P14 levels are surface-preparation levels/);
  assert.match(prompt, /fixed typed questions provided by the Decisions API/);
});

check("bounded JSON reader enforces streamed byte limits and rejects malformed JSON", async () => {
  const valid = await readBoundedJson(
    new Request("https://example.test", { method: "POST", body: '{"ok":true}' }),
    16
  );
  assert.deepEqual(valid, { value: { ok: true } });
  const tooLarge = await readBoundedJson(
    new Request("https://example.test", { method: "POST", body: "123456789" }),
    8
  );
  assert.deepEqual(tooLarge, { error: "too_large" });
  const malformed = await readBoundedJson(
    new Request("https://example.test", { method: "POST", body: "{" }),
    8
  );
  assert.deepEqual(malformed, { error: "invalid_json" });
});

check("result always carries sources, rights notes, and the non-endorsement disclaimer", () => {
  const result = composeInspectionResult(standards, answersFor(allFindingsNo()));
  assert.equal(result.sources.length, 3);
  for (const source of result.sources) {
    assert.ok(source.officialUrl.startsWith("https://"));
    assert.ok(source.rightsNote.length > 0);
  }
  assert.match(result.disclaimer, /not endorsed by PCA/);
  assert.match(result.disclaimer, /not an engineering inspection/);
});

check("an empty standard selection composes no findings instead of guessing", () => {
  const empty: InspectionStandard[] = [];
  const result = composeInspectionResult(empty, []);
  assert.equal(result.findings.length, 0);
  assert.equal(result.sources.length, 0);
  assert.match(result.summary, /not clear or close enough/);
});

void Promise.all(pendingChecks)
  .then(() => console.log(`\n${checks} checks passed`))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
