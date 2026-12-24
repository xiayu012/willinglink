// 网页新路里按处境递功能（2026-12-24 电脑串派活：进来时问一次，认出来就递，最多三样）。处境由 signs.ts 认，这里只排先后、照确定信息过滤。
// 正在漏水、停水那种由 urgent.ts 排到最前。
import { isRenter } from "@/lib/fretgone/features/home-kind";
import { needsEveryHome } from "./every-home";
import { DUES_ALL_ID, HAZARD_ID, needsHazardReport, needsInquiry, needsPresuitOffer, PRESUIT_ID, REPAIR_ID, STANDING_ID, WHO_ID } from "./first-step";
import { needsChase } from "./no-answer";
import { needsAnswer } from "./ask-rule";
import { needsTheRule } from "./show-rule";
import type { Has } from "./signs";

/** 按先后排好的功能编号。usable 挡掉写过的、这个州用不了的、不该给他的。 */
export function signHandoffs(has: Has, said: string, noted: unknown[], usable: (id: string) => boolean): string[] {
  const renter = isRenter(said);
  const rule = needsTheRule(has, said);
  const every = needsEveryHome(has, said);
  const chase = needsChase(has, said);
  const ids = [
    needsHazardReport(has, said, noted) && HAZARD_ID,
    (has("low_pressure") || has("work_next_door")) && REPAIR_ID,
    rule && (usable(rule.add) ? rule.add : "violation-response"),
    needsPresuitOffer(has, said, noted) && PRESUIT_ID,
    has("remove_or_sign") && "petition",
    every?.add,
    has("renter_between") && renter && WHO_ID,
    has("director_money") && "bank-access",
    has("director_money") && "board-manager",
    has("empty_seats") && "board-seats",
    has("chase_dues") && "board-dues-notice",
    has("no_meeting") && "hold-meeting",
    has("many_unpaid") && !renter && DUES_ALL_ID,
    has("revive") && !renter && STANDING_ID,
    needsInquiry(has, said) && "written-answer",
    chase && chase.add.find(usable),
  ].filter((id): id is string => Boolean(id) && usable(id as string));
  // 问能不能、凭哪条：别的什么都没有时才放。
  const ask = ids.length ? null : needsAnswer(has, said);
  return [...new Set(ask && usable(ask.add) ? [ask.add] : ids)];
}
