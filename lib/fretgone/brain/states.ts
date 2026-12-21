import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

// 长的州名先认，免得把 West Virginia 认成 Virginia。
const STATE_NAMES = new RegExp(`\\b(${[...MEETING_STATES].sort((a: string, b: string) => b.length - a.length).join("|").replace(/\./g, "\\.")})(?![a-z])`, "gi");
/** 一段话里提到的州（小写）。 */
export const stateNamed = (text: string) => [...new Set([...text.matchAll(STATE_NAMES)].map((m) => m[1].toLowerCase()))];
