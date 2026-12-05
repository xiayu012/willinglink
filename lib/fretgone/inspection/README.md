# FretGone visual inspection

Camera-first, standards-based **visual reference** for painted surfaces. It is
not an engineering inspection, a workmanship ruling, a legal determination, or
proof of hidden conditions.

## Layout

```
lib/fretgone/inspection/
  types.ts              data types only (no model / DB code)
  registry.ts           the ONLY extension point for standards
  standards/
    pca-p1.ts           PCA P1 — observable painted-surface finish
    pca-p14.ts          PCA P14 — surface-preparation levels
    pca-p8.ts           PCA P8 — maintenance / repainting context
    _template.ts        intentionally blank template
  prompt.ts             fixed questions + fixed response schema + prompt version
  compose.ts            thresholds + deterministic plain-English result
  assess.ts             final still → fixed typed answers (vendor boundary)
  live.ts               server-issued ephemeral Live token + fixed instructions
  guidance.ts           allowlist + hysteresis/cooldown for live cues
  tools/                allowlisted tools, signed evidence receipts and templates
  knowledge/            source catalog rules and source-entry template
  image.ts              hash, MIME allowlist, header dimension parser
  limits.ts             finite server-side limits
  config.ts             server-only API-key and storage configuration
  store.ts              narrow report/rate-limit persistence
```

Routes live in `app/inspection` and `app/api/fretgone/inspection`.

## Adding a standard

1. Copy `standards/_template.ts` to `standards/<publisher>-<id>.ts`.
2. Record publisher, **verified** exact edition/date, and the official URL.
   Keep `versionStatus: "pending-verification"` until a human checks them.
3. Write concise factual paraphrases. Do **not** paste the source document.
   If redistribution is not verified, keep
   `documentRedistribution: "not-verified"` and say so in `rightsNote`.
4. A question must be answerable from a still photo. Adhesion, moisture,
   measurements, preparation level, hidden damage, and cause belong in
   `alwaysNotAssessed`, never in a finding question.
5. Never write a pass/fail rule. Findings describe what is visible.
6. Register the standard in `registry.ts` (one line). Do not add a branch for a
   specific standard anywhere else.

Adding a standard does not require route, prompt, or database changes: the
prompt is built from the registry, and the result composition walks whatever
questions the standard declares.

## Rights and source boundary

- Publicly downloadable does **not** mean the complete PCA P1/P14/P8 PDFs may
  be copied into this repository or sent to a third-party model.
- This directory intentionally contains only concise paraphrases, publisher
  names, and source links.
- **TODO:** obtain written permission before storing or transmitting the full
  source documents or publisher reference images.
- Product copy states that FretGone is **not endorsed by PCA**.
- The CAI 2025 reserve-study note is unrelated to paint inspection and must not
  be used as a visual criterion or moved here.

## Live vs final assessment

- **Live** sees only throttled low-resolution preview frames. Its instructions
  and browser allowlist restrict visible cues to capture guidance and asking
  for a VIN label; it may invoke only the server-registered tools. Tool results
  are signed before being sent to the final assessment.
- **Final** runs on the selected full-quality still only, with fixed typed
  questions and calibrated thresholds. With an optional user rule/question it
  adds one typed comparison answer using verified evidence. Code composes the
  result; unconstrained model prose never becomes a finding.

## Tools and objective references

- `tools/README.md` documents the allowlisted tool registry and tool template.
- The only current tools are NHTSA vPIC VIN decode and Google Search Grounding.
- Search text and tool results are treated as evidence, not authority. The
  report keeps source URLs and query times. Manufacturer specifications do not
  prove actual vehicle use; an external legal definition is not assumed to
  control an HOA's governing documents.
- `knowledge/README.md` describes how to add original source material while
  preserving version, jurisdiction, applicability, source text and rights.

## Verification status

The enabled PCA source editions are the 2023-09-18 Industry Standards PDFs,
linked from each standard record. P1 defines properly painted surfaces in
relation to project documents, manufacturer data, finished lighting and normal
viewing position; a phone photo cannot certify those requirements. P14 Level 2
is a surface-preparation level, not a finish grade. The app reports visible
conditions only and does not award a level or pass/fail result.

The Gemini Decisions API (`gemini-decision-1`, v1beta) returns typed choices,
per-choice probabilities and confidence. Gemini Live receives only throttled
low-resolution frames for capture guidance. This deployment uses Google's free
tier, where submitted content may be used to improve Google products; the
feature page and privacy policy disclose that handling. The original photo is
not stored by FretGone. Real API behavior, pricing, and phone camera
compatibility must be verified with API and device testing.
