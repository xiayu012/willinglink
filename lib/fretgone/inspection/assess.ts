import "server-only";

import type { InspectionConfig } from "./config";
import { composeInspectionResult, questionsFor } from "./compose";
import { ASSESSMENT_PROMPT_VERSION, buildAssessmentPrompt } from "./prompt";
import type {
  AnswerChoice,
  InspectionResult,
  InspectionStandard,
  TypedAnswer,
} from "./types";

/**
 * Final still assessment.
 *
 * The exact vendor surface is isolated here so the rest of the product only
 * sees fixed typed answers. The request uses the Google Gen AI SDK's v1beta
 * "Decisions" contract: a fixed model (`gemini-decision-1` by default), fixed
 * questions, fixed typed choices, and a strict response schema. No free-form
 * model prose is trusted or persisted as a finding.
 *
 */

export type FinalAssessment = {
  answers: TypedAnswer[];
  result: InspectionResult;
  model: string;
  promptVersion: string;
};

type DecisionChoiceQuestion = {
  type: "choice";
  instructions: string;
  criteria: Record<string, string>;
};

type DecisionAnswer = {
  type?: unknown;
  choice?: unknown;
  probabilities?: unknown;
  confidence?: unknown;
};

type GenAiLike = {
  decisions: {
    create: (request: {
      model: string;
      input: Array<
        | { type: "text"; text: string }
        | {
            type: "image";
            data: string;
            mime_type: string;
            resolution: "medium";
          }
      >;
      questions: Record<string, DecisionChoiceQuestion>;
    }) => Promise<{ answers?: Record<string, DecisionAnswer> }>;
  };
};

export class AssessmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssessmentError";
  }
}

async function genAiClient(apiKey: string): Promise<GenAiLike> {
  const sdk = await import("@google/genai");
  return new sdk.GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
  }) as unknown as GenAiLike;
}

export async function runFinalAssessment(args: {
  config: InspectionConfig;
  bytes: Uint8Array;
  mimeType: string;
  standards: readonly InspectionStandard[];
}): Promise<FinalAssessment> {
  if (!args.config.apiKey) {
    throw new AssessmentError("inspection is not configured");
  }

  const ai = await genAiClient(args.config.apiKey);
  const prompt = buildAssessmentPrompt(args.standards);
  const base64 = Buffer.from(args.bytes).toString("base64");

  let response: Awaited<ReturnType<GenAiLike["decisions"]["create"]>>;
  try {
    response = await ai.decisions.create({
      model: args.config.decisionsModel,
      input: [
        { type: "text", text: prompt },
        {
          type: "image",
          data: base64,
          mime_type: args.mimeType,
          resolution: "medium",
        },
      ],
      questions: decisionQuestions(args.standards),
    });
  } catch (error) {
    throw new AssessmentError(
      error instanceof Error ? error.message : "image assessment failed"
    );
  }

  const answers = validateDecisionAnswers(response.answers, args.standards);
  const result = composeInspectionResult(args.standards, answers);

  return {
    answers,
    result,
    model: args.config.decisionsModel,
    promptVersion: ASSESSMENT_PROMPT_VERSION,
  };
}

export function decisionQuestions(
  standards: readonly InspectionStandard[]
): Record<string, DecisionChoiceQuestion> {
  return Object.fromEntries(
    questionsFor(standards).map((question) => [
      providerQuestionId(question.id),
      {
        type: "choice" as const,
        instructions: question.prompt,
        criteria: Object.fromEntries(
          question.choices.map((choice) => [choice, choiceDescription(choice)])
        ),
      },
    ])
  );
}

function choiceDescription(choice: AnswerChoice): string {
  switch (choice) {
    case "yes":
      return "The condition described in the question is clearly visible in the photographed area.";
    case "no":
      return "The condition described in the question is clearly absent from the photographed area.";
    case "cannot_tell":
      return "This photo does not provide enough visual evidence to determine the answer.";
    case "not_applicable":
      return "The question does not apply to the subject or visible area in this photo.";
    case "new":
      return "The photo itself supports that this appears to be recently applied work; no date or responsible party can be inferred.";
    case "existing":
      return "The photo itself supports that this appears to be existing or maintained paint.";
  }
}

export function validateDecisionAnswers(
  rawAnswers: unknown,
  standards: readonly InspectionStandard[]
): TypedAnswer[] {
  const questions = questionsFor(standards);
  const byId = new Map(questions.map((question) => [question.id, question]));
  const providerIds = new Map(
    questions.map((question) => [providerQuestionId(question.id), question.id])
  );
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    throw new AssessmentError("assessment response had no typed answers");
  }
  const recordAnswers = rawAnswers as Record<string, DecisionAnswer>;
  const accepted = new Map<string, TypedAnswer>();
  for (const [id, answer] of Object.entries(recordAnswers)) {
    const question = byId.get(id) ?? byId.get(providerIds.get(id) ?? "");
    if (!question || !answer || answer.type !== "choice") continue;
    if (!isChoice(question.choices, answer.choice)) continue;
    if (!answer.probabilities || typeof answer.probabilities !== "object") continue;
    const probability = Number(
      (answer.probabilities as Record<string, unknown>)[answer.choice]
    );
    const confidence = Number(answer.confidence);
    if (!Number.isFinite(probability) || !Number.isFinite(confidence)) continue;
    accepted.set(question.id, {
      questionId: question.id,
      choice: answer.choice,
      probability: Math.min(1, Math.max(0, probability)),
      confidence: Math.min(1, Math.max(0, confidence)),
    });
  }

  // Every fixed question gets an answer. Missing/unknown answers become
  // "cannot_tell" so the composed result reports "not assessed" instead of
  // silently treating the absence as a clean surface.
  return questions.map(
    (question) =>
      accepted.get(question.id) ?? {
        questionId: question.id,
        choice: "cannot_tell" as AnswerChoice,
        probability: 0,
        confidence: 0,
      }
  );
}

function providerQuestionId(id: string): string {
  // Decisions API question keys allow only alphanumeric characters, `_`, and
  // `-`. Keep the dotted IDs internally and in stored reports, translating
  // only at the provider boundary.
  return id.replaceAll(".", "__");
}

function isChoice(
  choices: readonly AnswerChoice[],
  value: unknown
): value is AnswerChoice {
  return typeof value === "string" && (choices as readonly string[]).includes(value);
}
