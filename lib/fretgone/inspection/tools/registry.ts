import { Type, type FunctionDeclaration } from "@google/genai";

/** The model can call only tools explicitly listed here. */
export const INSPECTION_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "decode_vehicle_vin",
    description:
      "Decode a clearly visible 17-character vehicle VIN with the free U.S. NHTSA vPIC database when vehicle manufacturer specifications could help answer the user's stated question. Do not infer actual commercial use from specifications. Call only after the VIN is legible in the camera; otherwise ask the user to show the VIN label.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        vin: {
          type: Type.STRING,
          description: "The clearly legible 17-character VIN.",
        },
        modelYear: {
          type: Type.INTEGER,
          description: "Model year if visible or known; omit if unknown.",
        },
      },
      required: ["vin"],
    },
  },
  {
    name: "search_reference_sources",
    description:
      "Search for objective definitions or rules relevant to the user's question. Prefer official government, statute, court, recognized standards body, or authoritative publisher sources. Search only when external definitions are needed; return sources and avoid treating an unrelated definition as controlling.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description:
            "A concise query derived from the user's stated question and visible subject.",
        },
      },
      required: ["query"],
    },
  },
];

export const ALLOWED_INSPECTION_TOOL_NAMES = [
  "decode_vehicle_vin",
  "search_reference_sources",
] as const;

export function isAllowedInspectionToolName(
  name: string
): name is (typeof ALLOWED_INSPECTION_TOOL_NAMES)[number] {
  return (ALLOWED_INSPECTION_TOOL_NAMES as readonly string[]).includes(name);
}
