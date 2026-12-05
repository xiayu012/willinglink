import type {
  ComposedFinding,
  InspectionQuestion,
  InspectionResult,
  InspectionStandard,
  StandardSource,
  TypedAnswer,
} from "./types";

/**
 * Deterministic thresholds. The model answers fixed typed questions; this code
 * decides what the answer is allowed to mean. No unconstrained model prose ever
 * becomes a finding.
 */
export const CONFIRM_THRESHOLD = 0.65;
export const POSSIBLE_THRESHOLD = 0.4;

export function questionsFor(
  standards: readonly InspectionStandard[]
): InspectionQuestion[] {
  return standards.flatMap((standard) => standard.questions);
}

function answerMap(
  answers: readonly TypedAnswer[]
): Map<string, TypedAnswer> {
  const map = new Map<string, TypedAnswer>();
  for (const answer of answers) {
    // Later duplicates are ignored: fixed questions have one answer.
    if (!map.has(answer.questionId)) map.set(answer.questionId, answer);
  }
  return map;
}

function sourcesFor(
  standards: readonly InspectionStandard[]
): StandardSource[] {
  return standards.map((standard) => ({
    id: standard.id,
    label: standard.label,
    publisher: standard.publisher,
    version: standard.version,
    versionStatus: standard.versionStatus,
    officialUrl: standard.officialUrl,
    scope: standard.scope,
    appliesWhen: standard.appliesWhen,
    documentRedistribution: standard.documentRedistribution,
    rightsNote: standard.rightsNote,
  }));
}

function pushUnique(list: string[], value: string): void {
  if (!list.includes(value)) list.push(value);
}

function contextFor(
  question: InspectionQuestion,
  answer: TypedAnswer | undefined
): string | null {
  if (!answer || answerCertainty(answer) < POSSIBLE_THRESHOLD) return null;
  return question.contextByChoice?.[answer.choice] ?? null;
}

function answerCertainty(answer: TypedAnswer): number {
  return Math.min(answer.probability, answer.confidence);
}

/**
 * Compose the plain-English report from typed answers and calibrated
 * thresholds. Pure and deterministic; unit-tested without a model.
 */
export function composeInspectionResult(
  standards: readonly InspectionStandard[],
  answers: readonly TypedAnswer[]
): InspectionResult {
  const byId = answerMap(answers);
  const context: string[] = [];
  const findings: ComposedFinding[] = [];
  const checkedNotSeen: string[] = [];
  const notAssessed: string[] = [];

  for (const standard of standards) {
    for (const value of standard.alwaysNotAssessed) pushUnique(notAssessed, value);
  }

  const usability = questionsFor(standards).find(
    (question) => question.role === "usability"
  );
  const usabilityAnswer = usability ? byId.get(usability.id) : undefined;
  const usable =
    usabilityAnswer?.choice === "yes" &&
    answerCertainty(usabilityAnswer) >= POSSIBLE_THRESHOLD;

  const limitations = [
    "A still photo shows only the visible surface in that one view.",
    "Photos cannot establish coating adhesion, surface-preparation level, moisture, hidden damage, millimeter-level gaps or precise measurements, structural safety, or who caused a condition.",
    ...standards.flatMap((standard) => standard.limitations),
  ];

  if (!usable) {
    return {
      title: "Paint visual reference",
      summary:
        "This photo is not clear or close enough for a paint visual reference. Retake it in even light, hold the camera steady, and fill the frame with the painted surface. This is not a pass/fail determination.",
      context,
      findings: [],
      checkedNotSeen: [],
      notAssessed: [
        ...notAssessed,
        "All visible-condition checks — the photo was not usable",
      ],
      limitations: [
        "No visible-condition finding is reported when the photo is not usable.",
        ...limitations,
      ],
      sources: sourcesFor(standards),
      disclaimer: disclaimer(),
    };
  }

  for (const standard of standards) {
    for (const question of standard.questions) {
      const answer = byId.get(question.id);
      if (question.role === "usability") continue;

      if (question.role === "context") {
        const sentence = contextFor(question, answer);
        if (sentence) pushUnique(context, sentence);
        continue;
      }

      if (question.role === "unassessable") {
        pushUnique(notAssessed, question.label);
        continue;
      }

      if (!answer || answerCertainty(answer) < POSSIBLE_THRESHOLD) {
        pushUnique(notAssessed, question.label);
        continue;
      }

      if (answer.choice === "yes") {
        const detail =
          question.findingDetail ??
          "A visible condition related to this check is present in the photo.";
        findings.push({
          label: question.label,
          detail:
          answerCertainty(answer) >= CONFIRM_THRESHOLD
              ? detail
              : `Possible — the photo does not clearly confirm it. ${detail}`,
          standardId: question.standardId,
          criterionId: question.criterionId,
          confidence: Math.round(answer.confidence * 100) / 100,
          strength:
            answerCertainty(answer) >= CONFIRM_THRESHOLD ? "confirmed" : "possible",
        });
      } else if (answer.choice === "no") {
        if (answerCertainty(answer) >= CONFIRM_THRESHOLD) {
          pushUnique(checkedNotSeen, question.label);
        } else {
          pushUnique(notAssessed, question.label);
        }
      } else {
        pushUnique(
          notAssessed,
          `${question.label} — not visible or not applicable in this photo`
        );
      }
    }
  }

  const summary =
    findings.length === 0
      ? "This photo did not show the visible conditions checked. That does not mean the surface or work is free of defects, and it is not a pass/fail determination."
      : findings.some((finding) => finding.strength === "possible")
        ? "This photo suggests one or more visible conditions, but does not clearly confirm them. It is a visual reference, not a pass/fail determination."
        : "This photo shows one or more visible conditions. It is a visual reference, not a pass/fail determination.";

  return {
    title: "Paint visual reference",
    summary,
    context,
    findings,
    checkedNotSeen,
    notAssessed,
    limitations: [...new Set(limitations)],
    sources: sourcesFor(standards),
    disclaimer: disclaimer(),
  };
}

export function disclaimer(): string {
  return [
    "FretGone is not endorsed by PCA.",
    "This is a visual standards reference, not an engineering inspection, workmanship ruling, legal determination, or confirmation of hidden conditions.",
    "It cannot establish surface preparation, adhesion, moisture, hidden damage, millimeter-level gaps, precise dimensions, structural safety, or who caused a condition.",
  ].join(" ");
}
