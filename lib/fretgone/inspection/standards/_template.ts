import type { InspectionStandard } from "../types";

/**
 * BLANK TEMPLATE — copy this file, fill in every TODO, and register it in
 * `../registry.ts`. Keeping the template intentionally blank prevents the
 * product from shipping a half-written or unverified standard by accident.
 *
 * Rules for a new standard:
 * 1. Record the publisher, the exact edition/date you verified, and the
 *    official URL. Leave `versionStatus: "pending-verification"` until a human
 *    has actually checked it.
 * 2. Paraphrase factual criteria concisely. Do not paste the source document.
 *    If redistribution has not been verified, keep
 *    `documentRedistribution: "not-verified"` and say so in `rightsNote`.
 * 3. A question is something a still photo can answer. Anything physical
 *    (adhesion, moisture, measurements, hidden damage, cause) belongs in
 *    `alwaysNotAssessed`, not in a question.
 * 4. Never write a pass/fail rule. Findings describe what is visible.
 * 5. Set `enabled: true` only when the standard is ready for public use.
 */
export const templateStandard: InspectionStandard = {
  id: "TODO-stable-id",
  label: "TODO — human label",
  publisher: "TODO — publisher",
  version: "TODO — exact edition/date",
  versionStatus: "pending-verification",
  officialUrl: "TODO — official URL",
  scope: "TODO — what this standard covers",
  appliesWhen: "TODO — when it applies",
  documentRedistribution: "not-verified",
  rightsNote:
    "TODO — paraphrase only until redistribution permission is verified.",
  photoNeeds: [
    {
      view: "TODO — what the camera must show",
      cannotShow: ["TODO — what the photo still cannot establish"],
    },
  ],
  criteria: [
    {
      id: "TODO-criterion-id",
      text: "TODO — concise factual paraphrase",
      operationalNote: "TODO — optional FretGone explanation (not publisher text)",
    },
  ],
  questions: [
    {
      id: "TODO.standard.question-id",
      standardId: "TODO-stable-id",
      criterionId: "TODO-criterion-id",
      prompt: "TODO — a fixed question a still photo can answer",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "TODO — short label",
      findingDetail: "TODO — describe what is visible, never a pass/fail ruling",
    },
  ],
  alwaysNotAssessed: ["TODO — physical/hidden conditions a photo cannot show"],
  limitations: ["TODO — honest limitation sentence"],
  enabled: false,
};
