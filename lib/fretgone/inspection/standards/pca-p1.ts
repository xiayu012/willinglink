import type { InspectionStandard } from "../types";

/**
 * PCA P1 — observable painted-surface finish.
 *
 * Working note: this file intentionally contains only concise factual
 * paraphrases. The official PCA document is NOT copied here and must not be
 * uploaded to a third-party model in full. See ../README.md for the rights
 * boundary and the TODO that blocks storing the source document itself.
 *
 * P1 covers touch-up painting, damage repair, and the definition of a properly
 * painted surface. That definition is tied to contract documents, product data,
 * finished lighting, and a normal viewing position. A phone photo cannot
 * establish those conditions, so this tool reports only selected visible cues.
 */
export const pcaP1: InspectionStandard = {
  id: "pca-p1",
  label: "PCA P1 — touch-up, damage repair, and properly painted surfaces",
  publisher: "Painting Contractors Association (PCA)",
  version: "PCA Industry Standards, 2023-09-18 edition (P1)",
  versionStatus: "verified",
  officialUrl:
    "https://www.pcapainted.org/wp-content/uploads/2023/10/PCA-Industry-Standards_20230918-P1.pdf",
  scope:
    "Touch-up painting and damage repair; defines a properly painted surface in the context of project documents, manufacturer data, finished lighting, and normal viewing position.",
  appliesWhen:
    "The photo shows an architectural painted surface. This tool can record visible conditions only; it cannot determine contractual acceptance or contractor responsibility.",
  documentRedistribution: "not-verified",
  rightsNote:
    "Only concise factual paraphrases are used here. The PCA source document is not bundled or transmitted; verify redistribution rights before storing or sending the full document.",
  photoNeeds: [
    {
      view: "A sharp, evenly lit, straight-on view of the painted area, filling most of the frame.",
      cannotShow: [
        "adhesion or surface preparation",
        "hidden damage beneath the coating",
        "cause of a visible condition",
        "precise dimensions",
      ],
    },
  ],
  criteria: [
    {
      id: "p1-coverage",
      text: "PCA P1 defines a properly painted surface with reference to project documents and manufacturer technical data, and describes appearance as uniform in appearance, color, texture, hiding and sheen; it lists holidays, misses and insufficient coverage among conditions.",
      operationalNote:
        "A photo can show a visible apparent skip in the pictured area; it cannot establish project requirements, inspection lighting, viewing distance, extent, or acceptance.",
    },
    {
      id: "p1-application-marks",
      text: "PCA P1 lists foreign material, runs, sags, drips, splatters, spills, cracks and overspray among conditions in its properly painted surface definition.",
      operationalNote:
        "These are described as visible conditions, not as a ruling that the work fails.",
    },
    {
      id: "p1-texture",
      text: "PCA P1 refers to uniform texture as part of its definition; a photograph may show texture variation, but cannot determine whether it is significant under the required finished lighting and normal viewing position.",
      operationalNote:
        "The result never demands a flawless or luxury finish.",
    },
    {
      id: "p1-adjacent-uniformity",
      text: "PCA P1 refers to uniform color and sheen as part of its definition; a photograph may show apparent differences, while lighting and viewing angle can also affect appearance.",
      operationalNote:
        "A photo alone cannot confirm the cause of a color or sheen difference.",
    },
    {
      id: "p1-coating-breakdown",
      text: "PCA P1 includes cracks in its definition; visible peeling or blistering can also be recorded as conditions in the photographed coating.",
      operationalNote:
        "On existing paint this may be ordinary maintenance context; see PCA P8.",
    },
  ],
  questions: [
    {
      id: "pca-p1.usability",
      standardId: "pca-p1",
      criterionId: "p1-coverage",
      prompt:
        "Is this photo sharp, evenly lit, and pointed at a painted architectural surface?",
      choices: ["yes", "no", "cannot_tell"],
      role: "usability",
      label: "Photo usable for a visual check",
    },
    {
      id: "pca-p1.skips",
      standardId: "pca-p1",
      criterionId: "p1-coverage",
      prompt:
        "Are there clearly visible areas where the coating did not cover the intended surface (skips or holidays)?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "Visible uncoated areas",
      findingDetail:
        "A clearly uncoated area is visible in this photo. A photo cannot establish how much area is affected or why it occurred.",
    },
    {
      id: "pca-p1.runs",
      standardId: "pca-p1",
      criterionId: "p1-application-marks",
      prompt:
        "Are there clearly visible drips, runs, sags, overspray, or foreign particles in the coating?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "Visible drips, runs, sags, or contamination",
      findingDetail:
        "Visible application marks or contamination are present in this photo. The photo cannot establish their extent across the work or their cause.",
    },
    {
      id: "pca-p1.texture",
      standardId: "pca-p1",
      criterionId: "p1-texture",
      prompt:
        "Does the surface texture look noticeably uneven beyond ordinary roller or brush stipple?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "Noticeably uneven texture",
      findingDetail:
        "Noticeably uneven texture is visible. Ordinary roller or brush texture is normal and is not treated as a defect; the photo cannot distinguish substrate texture, lighting, or an application condition.",
    },
    {
      id: "pca-p1.adjacent",
      standardId: "pca-p1",
      criterionId: "p1-adjacent-uniformity",
      prompt:
        "Is there a clearly visible color or sheen difference between adjacent painted areas?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "Visible color or sheen difference",
      findingDetail:
        "A color or sheen difference is visible. Lighting, viewing angle, and different paint batches can produce this, so the photo alone cannot confirm the cause.",
    },
    {
      id: "pca-p1.breakdown",
      standardId: "pca-p1",
      criterionId: "p1-coating-breakdown",
      prompt:
        "Are there clearly visible cracks, peeling, or blistering in the painted surface?",
      choices: ["yes", "no", "cannot_tell", "not_applicable"],
      role: "finding",
      label: "Visible cracks, peeling, or blistering",
      findingDetail:
        "Visible cracks, peeling, or blistering are present. The photo cannot establish whether this is new work or existing paint, how deep it goes, or what caused it.",
    },
  ],
  alwaysNotAssessed: [
    "Coating adhesion and the result of any tape or pull test",
    "Surface-preparation level (see PCA P14)",
    "Moisture content and hidden damage beneath the coating",
    "Structural safety and code compliance",
    "Who caused an observed condition",
  ],
  limitations: [
    "PCA P1's definition is not a visual grade that this product can certify from a phone photo. The product reports a short list of visible conditions and does not impose a luxury finish target or decide contract acceptance.",
        "A still photo cannot establish the contract or manufacturer requirements, finished-lighting and normal-view conditions, preparation, adhesion, moisture, hidden damage, millimeter-level gaps, precise dimensions, or responsibility.",
  ],
  enabled: true,
};
