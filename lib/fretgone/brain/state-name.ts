// AI 在工具里填的州，写全名、写缩写都认（原来开索赔案只收 “FL”，照片记录只收 “Florida”，他说过了还去问一遍）。
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { stateCode } from "./law-search";

const NAMES = new Map((MEETING_STATES as readonly string[]).map((name) => [stateCode(name), name]));
/** 州的全名；认不出返回空。 */
export const stateName = (given: unknown): string => NAMES.get(stateCode(String(given ?? "").slice(0, 60))) ?? "";
/** 工具参数里的州都换成全名，认不出的原样。draft_letter、fill_form 的州在 facts 里。 */
export function withStateName(args: Record<string, unknown>): Record<string, unknown> {
  const fix = (o: Record<string, unknown>) => { const name = typeof o.state === "string" && stateName(o.state); return name ? { ...o, state: name } : o; };
  const facts = args.facts;
  return { ...fix(args), ...(facts && typeof facts === "object" && !Array.isArray(facts) ? { facts: fix(facts as Record<string, unknown>) } : {}) };
}
