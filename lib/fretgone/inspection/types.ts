/**
 * Shared, code-only types for the FretGone visual-inspection service.
 *
 * Nothing in this module talks to a model or the database. A standard is data:
 * adding one must not require a business-specific branch anywhere else.
 */

export const ANSWER_CHOICES = [
  "yes",
  "no",
  "cannot_tell",
  "not_applicable",
  "new",
  "existing",
] as const;

export type AnswerChoice = (typeof ANSWER_CHOICES)[number];

/**
 * How a question participates in the deterministic result composition.
 *
 * - `usability`: whether the still image is good enough to check at all.
 * - `finding`: an observable condition in the photo.
 * - `context`: sets context (for example new work versus maintained paint);
 *   it never becomes a defect finding by itself.
 * - `unassessable`: something ordinary photos cannot establish. Answers are
 *   recorded but always reported as "not assessed".
 */
export type QuestionRole = "usability" | "finding" | "context" | "unassessable";

export type InspectionQuestion = {
  /** Stable id, used in persisted audit rows and in the model response. */
  id: string;
  standardId: string;
  criterionId: string;
  prompt: string;
  choices: AnswerChoice[];
  role: QuestionRole;
  /** Plain-English label used in the composed result. */
  label: string;
  /**
   * Factual detail appended when the model reports the affirmative choice.
   * Must describe what is visible, never a pass/fail or code conclusion.
   */
  findingDetail?: string;
  /** Context sentences keyed by the answer choice. */
  contextByChoice?: Partial<Record<AnswerChoice, string>>;
};

export type FactualCriterion = {
  id: string;
  /** Concise factual paraphrase derived from the source standard. */
  text: string;
  /** Operational explanation written by FretGone, not the publisher. */
  operationalNote?: string;
};

export type PhotoNeed = {
  /** What the camera needs to show for this criterion to be checkable. */
  view: string;
  /** What the photo still cannot establish. */
  cannotShow: string[];
};

export type InspectionStandard = {
  /** Stable id. Changing it invalidates stored cache keys. */
  id: string;
  /** Human label. */
  label: string;
  publisher: string;
  /** Exact edition/date when verified; otherwise an explicit pending marker. */
  version: string;
  /**
   * `verified` means a human confirmed the edition/date/URL against the
   * publisher. Never set this to true from an assumption.
   */
  versionStatus: "verified" | "pending-verification";
  /** Official publisher URL. */
  officialUrl: string;
  scope: string;
  /** When the standard applies. */
  appliesWhen: string;
  /** Whether the publisher allows redistributing the source document. */
  documentRedistribution: "not-verified" | "permitted" | "not-permitted";
  /** Short rights reminder shown alongside results. */
  rightsNote: string;
  photoNeeds: PhotoNeed[];
  criteria: FactualCriterion[];
  questions: InspectionQuestion[];
  /** Statements that must always appear as "not assessed" regardless of answers. */
  alwaysNotAssessed: string[];
  /** Extra limitation sentences contributed by this standard. */
  limitations: string[];
  enabled: boolean;
};

export type TypedAnswer = {
  questionId: string;
  choice: AnswerChoice;
  /** Calibrated probability assigned to the chosen option, 0..1. */
  probability: number;
  /** Model-reported confidence in that answer, 0..1. */
  confidence: number;
};

/**
 * Exact question contract persisted with each report, so an old report can be
 * audited even after the registry text changes.
 */
export type QuestionSnapshot = Pick<
  InspectionQuestion,
  "id" | "standardId" | "criterionId" | "prompt" | "choices" | "role"
>;

export type ComposedFinding = {
  label: string;
  detail: string;
  standardId: string;
  criterionId: string;
  confidence: number;
  /** `confirmed` means the model was confident; it is still only a visual report. */
  strength: "confirmed" | "possible";
};

export type StandardSource = {
  id: string;
  label: string;
  publisher: string;
  version: string;
  versionStatus: InspectionStandard["versionStatus"];
  officialUrl: string;
  scope: string;
  appliesWhen: string;
  documentRedistribution: InspectionStandard["documentRedistribution"];
  rightsNote: string;
};

export type InspectionResult = {
  title: string;
  summary: string;
  context: string[];
  findings: ComposedFinding[];
  checkedNotSeen: string[];
  notAssessed: string[];
  limitations: string[];
  sources: StandardSource[];
  objectiveAssessment?: {
    question: string;
    outcome:
      | "supports"
      | "does_not_support"
      | "cannot_determine"
      | "not_applicable";
    confidence: number;
    facts: Array<{ label: string; value: string; sourceId: string }>;
    references: Array<{
      title: string;
      url: string;
      publisher?: string;
      queriedAt: string;
    }>;
    limitations: string[];
  };
  disclaimer: string;
};
