import { questionsFor } from "./compose";
import type { InspectionStandard } from "./types";

/**
 * Version string for the fixed assessment contract. Changing the questions,
 * choices, thresholds, or this prompt must bump this value; the value is part
 * of the image cache key and is persisted with every report for audit.
 */
export const ASSESSMENT_PROMPT_VERSION = "fretgone-inspection-2026-12-05.2";

export const DEFAULT_DECISIONS_MODEL = "gemini-decision-1";

export function buildAssessmentPrompt(
  standards: readonly InspectionStandard[]
): string {
  const questions = questionsFor(standards);
  const criteria = standards.flatMap((standard) =>
    standard.criteria.map(
      (criterion) =>
        `- [${standard.id}/${criterion.id}] ${criterion.text}` +
        (criterion.operationalNote
          ? `\n  FretGone note: ${criterion.operationalNote}`
          : "")
    )
  );

  const questionLines = questions.map((question) => {
    const roleNote =
      question.role === "usability"
        ? " This question decides whether the photo is usable at all."
        : question.role === "unassessable"
          ? " A photo cannot establish this condition."
          : question.role === "context"
            ? " This sets context only; it is not a defect finding."
            : "";
    return `- id: ${question.id}\n  question: ${question.prompt}\n  allowed choices: ${question.choices.join(", ")}.${roleNote}`;
  });

  return [
    "You are checking a single still photograph of a painted architectural surface.",
    "Answer only the fixed typed questions provided by the Decisions API. Use the supplied choice descriptions and criteria.",
    "Use only what is visible in this photograph.",
    "If the photograph does not show something clearly, choose cannot_tell (or not_applicable when the question plainly does not apply).",
    "Do not add questions. Do not describe workmanship. Do not decide whether work passes or fails. Do not infer hidden conditions, causes, or responsibility.",
    "Ordinary roller or brush texture is normal. Existing or maintained paint is not required to look newly painted. P14 levels are surface-preparation levels, never cosmetic grades.",
    "",
    "Fixed criteria (concise factual paraphrases and FretGone operational notes):",
    ...criteria,
    "",
    "Fixed questions:",
    ...questionLines,
    "",
    "Do not add questions or return free-form findings. The application will compose any user-facing result from your typed answers.",
  ].join("\n");
}
