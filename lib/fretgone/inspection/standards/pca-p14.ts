import type { InspectionStandard } from "../types";

/**
 * PCA P14 — surface-preparation levels.
 *
 * Critical distinction for this product: P14 levels describe HOW MUCH surface
 * preparation was specified or performed. They are not cosmetic grades and a
 * Level 2 result is not an approval of the final finish. A photograph cannot
 * establish a preparation level, adhesion, moisture, or hidden damage. The
 * result therefore reports "not assessed" instead of awarding a level.
 *
 * The official document is not copied here; see ../README.md.
 */
export const pcaP14: InspectionStandard = {
  id: "pca-p14",
  label: "PCA P14 — surface-preparation levels",
  publisher: "Painting Contractors Association (PCA)",
  version: "PCA Industry Standards, 2023-09-18 edition (P14)",
  versionStatus: "verified",
  officialUrl:
    "https://www.pcapainted.org/wp-content/uploads/2023/10/PCA-Industry-Standards_20230918-P14.pdf",
  scope:
    "Surface-preparation levels used to specify or describe preparation before coating.",
  appliesWhen:
    "A contractor or owner wants to discuss the preparation level behind a painted surface.",
  documentRedistribution: "not-verified",
  rightsNote:
    "Only a concise factual paraphrase is used. The PCA source document is not bundled or transmitted.",
  photoNeeds: [
    {
      view: "Preparation is normally confirmed by the specification, surface observations before coating, and physical tests.",
      cannotShow: [
        "the specified preparation level",
        "the preparation actually performed",
        "adhesion or tape-test results",
        "moisture content",
        "hidden damage beneath the coating",
      ],
    },
  ],
  criteria: [
    {
      id: "p14-is-preparation",
      text: "P14 levels describe surface-preparation levels; they are not cosmetic finish grades.",
      operationalNote:
        "A Level 2 preparation level does not mean the finished coating looks better or worse than another level.",
    },
    {
      id: "p14-not-photographic",
      text: "A photograph of a finished coating cannot establish which preparation level was specified or performed.",
      operationalNote:
        "The product returns 'not assessed' rather than claiming a surface meets a P14 level.",
    },
    {
      id: "p14-adhesion",
      text: "Adhesion and any tape/pull test are physical checks, not visible properties of a finished photo.",
      operationalNote: "Adhesion is always reported as not assessed from a photo.",
    },
    {
      id: "p14-moisture-hidden",
      text: "Moisture content and hidden damage beneath the coating require measurements or inspection methods beyond an ordinary photo.",
      operationalNote:
        "Moisture and hidden damage are always reported as not assessed from a photo.",
    },
  ],
  questions: [
    {
      id: "pca-p14.prep-level",
      standardId: "pca-p14",
      criterionId: "p14-not-photographic",
      prompt:
        "Can this photo establish the surface-preparation level (for example P14 Level 2) that was specified or performed?",
      choices: ["yes", "no", "cannot_tell"],
      role: "unassessable",
      label: "Surface-preparation level",
    },
    {
      id: "pca-p14.adhesion",
      standardId: "pca-p14",
      criterionId: "p14-adhesion",
      prompt:
        "Can this photo establish coating adhesion or the result of a tape or pull test?",
      choices: ["yes", "no", "cannot_tell"],
      role: "unassessable",
      label: "Coating adhesion / tape test",
    },
    {
      id: "pca-p14.moisture",
      standardId: "pca-p14",
      criterionId: "p14-moisture-hidden",
      prompt:
        "Can this photo establish moisture content or hidden damage beneath the coating?",
      choices: ["yes", "no", "cannot_tell"],
      role: "unassessable",
      label: "Moisture and hidden damage",
    },
  ],
  alwaysNotAssessed: [
    "The specified or performed P14 preparation level",
    "Coating adhesion and any tape or pull test",
    "Moisture content and hidden damage beneath the coating",
  ],
  limitations: [
    "P14 levels are surface-preparation levels, not cosmetic grades. This product never treats a P14 level as a finish score or as a pass/fail result.",
    "No photograph can show that a surface meets P14 Level 2 or any other preparation level.",
  ],
  enabled: true,
};
