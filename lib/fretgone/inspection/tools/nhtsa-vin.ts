import "server-only";

import { z } from "zod";
import type { InspectionEvidence } from "./types";

const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;
const NHTSA_SOURCE = "https://vpic.nhtsa.dot.gov/api/";

const nhtsaResponseSchema = z.object({
  Results: z.array(z.record(z.string(), z.unknown())).min(1),
});

/** Decode manufacturer-submitted vehicle data using NHTSA's public vPIC API. */
export async function decodeVin(
  vinInput: string,
  modelYear?: number
): Promise<InspectionEvidence> {
  const vin = vinInput.trim().toUpperCase();
  if (!VIN_PATTERN.test(vin))
    throw new Error("VIN must contain 17 valid characters.");
  if (
    modelYear !== undefined &&
    (!Number.isInteger(modelYear) ||
      modelYear < 1981 ||
      modelYear > new Date().getUTCFullYear() + 1)
  ) {
    throw new Error("The model year is outside the supported range.");
  }

  const pathYear = modelYear
    ? `?modelyear=${modelYear}&format=json`
    : "?format=json";
  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}${pathYear}`;
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(`NHTSA vPIC returned HTTP ${response.status}.`);
  const parsed = nhtsaResponseSchema.safeParse(await response.json());
  if (!parsed.success)
    throw new Error("NHTSA returned an unexpected response.");
  const row = parsed.data.Results[0]!;
  const fields = [
    ["VIN", "VIN"],
    ["Make", "Manufacturer make"],
    ["Model", "Model"],
    ["ModelYear", "Model year"],
    ["VehicleType", "Vehicle type"],
    ["BodyClass", "Body class"],
    ["GVWR", "Gross vehicle weight rating"],
    ["VehicleDescriptor", "Vehicle descriptor"],
    ["ErrorCode", "NHTSA decode error code"],
    ["ErrorText", "NHTSA decode notes"],
  ] as const;
  const facts: Record<string, string> = {};
  for (const [key, label] of fields) {
    const value = row[key];
    if (
      typeof value === "string" &&
      value.trim() &&
      value.trim() !== "Not Applicable"
    ) {
      facts[label] = value.trim().slice(0, 500);
    }
  }
  const decodeError = typeof row.ErrorCode === "string" ? row.ErrorCode.trim() : "";
  return {
    id: `nhtsa-${crypto.randomUUID()}`,
    kind: "nhtsa_vin",
    title: "NHTSA vPIC VIN decode",
    summary: "Manufacturer-submitted vehicle specifications decoded by NHTSA.",
    facts,
    sources: [
      {
        title: "NHTSA vPIC API",
        url: NHTSA_SOURCE,
        publisher: "National Highway Traffic Safety Administration",
      },
    ],
    queriedAt: new Date().toISOString(),
    limitations: [
      "vPIC values are manufacturer-submitted specifications and may be incomplete or incorrect.",
      ...(decodeError && decodeError !== "0" ? ["NHTSA reported an issue decoding this VIN; treat the returned values as unconfirmed."] : []),
      "Vehicle specifications do not establish how the vehicle is actually used, who owns it, or whether an HOA rule legally applies.",
    ],
  };
}
