import type { InspectionStandard } from "../types";

/**
 * PCA P8 — maintenance / repainting context.
 *
 * P8 is maintenance context. It must never require old paint to look newly
 * painted, and the product must not compare existing/maintained paint with a
 * new-work standard. When the photo cannot tell new work from maintained paint,
 * the result says exactly that instead of inventing a finding.
 *
 * The official document is not copied here; see ../README.md.
 */
export const pcaP8: InspectionStandard = {
  id: "pca-p8",
  label: "PCA P8 — maintenance of paints and coatings",
  publisher: "Painting Contractors Association (PCA)",
  version: "PCA Industry Standards, 2023-09-18 edition (P8)",
  versionStatus: "verified",
  officialUrl:
    "https://www.pcapainted.org/wp-content/uploads/2023/10/PCA-Industry-Standards_20230918-P8.pdf",
  scope:
    "Owner maintenance program for painted and coated surfaces, including periodic inspection and repair.",
  appliesWhen:
    "The painted surface may be existing or previously maintained paint rather than new work.",
  documentRedistribution: "not-verified",
  rightsNote:
    "Only a concise factual paraphrase is used. The PCA source document is not bundled or transmitted.",
  photoNeeds: [
    {
      view: "A wider view that includes adjacent trim, edges, and the surrounding surface.",
      cannotShow: [
        "when the coating was applied",
        "whether the surface is maintained or new work",
        "the history of previous repairs",
      ],
    },
  ],
  criteria: [
    {
      id: "p8-maintenance-context",
      text: "Maintenance repainting is ordinary; existing paint is not required to look newly painted.",
      operationalNote:
        "Visible wear on maintained paint is recorded as context, not automatically as a new-work defect.",
    },
    {
      id: "p8-new-vs-existing",
      text: "A photo may or may not show enough context to distinguish new work from existing or maintained paint.",
      operationalNote:
        "When the photo cannot tell, the result says the image cannot tell.",
    },
    {
      id: "p8-no-comparison",
      text: "An existing surface should not be judged against a new-work finish expectation.",
      operationalNote:
        "The result never implies an old surface must look newly painted.",
    },
  ],
  questions: [
    {
      id: "pca-p8.age-context",
      standardId: "pca-p8",
      criterionId: "p8-new-vs-existing",
      prompt:
        "Does this painted surface appear to be newly applied work, or existing/maintained paint, or can the photo not tell?",
      choices: ["new", "existing", "cannot_tell"],
      role: "context",
      label: "New work versus existing/maintained paint",
      contextByChoice: {
        new: "The photo appears to show recently applied work, based only on what is visible.",
        existing:
          "The photo appears to show existing or maintained paint. Existing paint is not required to look newly painted.",
        cannot_tell:
          "The photo cannot tell whether this is new work or existing/maintained paint.",
      },
    },
    {
      id: "pca-p8.wear-consistent",
      standardId: "pca-p8",
      criterionId: "p8-maintenance-context",
      prompt:
        "Does the visible wear look consistent with ordinary aging or maintenance rather than one specific visible defect?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "context",
      label: "Wear consistent with ordinary aging",
      contextByChoice: {
        yes: "Any visible wear is consistent with ordinary aging or maintenance; old paint is not compared with a new-work finish.",
        cannot_tell:
          "The photo cannot tell whether the visible wear is ordinary aging or a specific condition.",
      },
    },
    {
      id: "pca-p8.new-work-evidence",
      standardId: "pca-p8",
      criterionId: "p8-new-vs-existing",
      prompt:
        "Does the photo itself show clear evidence of recent new work (for example fresh masking lines or a fully uniform new coating across the area)?",
      choices: ["yes", "no", "cannot_tell"],
      role: "context",
      label: "Photo evidence of recent new work",
      contextByChoice: {
        yes: "The photo contains some evidence of recent work, but it cannot establish who did it, when, or whether it complies.",
        no: "The photo does not show clear evidence of recent new work.",
        cannot_tell:
          "The photo cannot establish whether the surface is recent new work.",
      },
    },
  ],
  alwaysNotAssessed: [
    "When the coating was applied and its maintenance history",
    "Who performed the work",
    "Whether the surface is new work or maintained paint — a photo often cannot tell",
  ],
  limitations: [
    "PCA P8 is maintenance context. Existing or maintained paint is not required to look newly painted.",
    "A photo cannot reliably distinguish new work from existing paint, or establish the maintenance history.",
  ],
  enabled: true,
};
