import "server-only";

/**
 * Copy this file to a descriptive name when adding a verified tool.
 * Keep inputs bounded, validate them, call only the intended source, add a
 * timeout, and return InspectionEvidence with source, query time and limits.
 * Then register the declaration and dispatcher in registry.ts / the API route.
 */
export async function runTemplateTool(_input: unknown): Promise<never> {
  throw new Error("Template tool is not registered.");
}
