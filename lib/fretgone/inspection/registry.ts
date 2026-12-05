import type { InspectionStandard } from "./types";
import { pcaP1 } from "./standards/pca-p1";
import { pcaP14 } from "./standards/pca-p14";
import { pcaP8 } from "./standards/pca-p8";

/**
 * The only extension point for standards.
 *
 * Adding a standard = add one data file under `standards/` and one line here.
 * No route, prompt, or database code should branch on a specific standard id.
 */
export const INSPECTION_STANDARDS: readonly InspectionStandard[] = [
  pcaP1,
  pcaP14,
  pcaP8,
];

export function enabledStandards(): InspectionStandard[] {
  return INSPECTION_STANDARDS.filter((standard) => standard.enabled);
}

export function selectStandards(ids?: readonly string[]): InspectionStandard[] {
  const enabled = enabledStandards();
  if (!ids || ids.length === 0) return enabled;
  const wanted = new Set(ids);
  return enabled.filter((standard) => wanted.has(standard.id));
}

export function standardsVersionSignature(
  standards: readonly InspectionStandard[]
): string {
  return [...standards]
    .map((standard) => `${standard.id}@${standard.version}`)
    .sort()
    .join(",");
}
