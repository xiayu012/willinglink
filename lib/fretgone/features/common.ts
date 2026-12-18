import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import type { FeatureField } from "./types";

/** “房子在哪个州”：信的内容随州变的功能都用这一栏，必填。 */
export const STATE: FeatureField = { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: MEETING_STATES as readonly string[], required: true, ask: "Which state is the home in?" };

/** 同一栏，但聊天和导购里不专门问（只有个别州的信不一样）；页面上仍然先选州。 */
export const STATE_NOT_ASKED: FeatureField = { ...STATE, required: false, ask: undefined, gate: true };
