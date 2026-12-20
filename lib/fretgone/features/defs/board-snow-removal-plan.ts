import { boardSnowPlanLetter, SNOW_AREAS } from "@/workers/gmail/board-snow-removal-plan.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：入冬前把本季的除雪安排一次发给全体业主（2026-12-20，网页访客请求 #14：俄亥俄州一位董事说每年秋天业主都来问雪清不清、什么时候清、人行道归谁）。
// 不引法条（积雪、结冰的责任各州不同，没读过条文），不替协会编规矩：董事填什么、信里就写什么，没填的整段省掉。
// 栏位顺序有意安排：先说协会清哪些地方、谁去清，再说业主自己清什么，然后才是触发深度、时限、撒盐、漏清了往哪报；季节和补充的话放最后。
export const boardSnowRemovalPlan: FeatureManifest = {
  id: "board-snow-removal-plan",
  title: "You are on the board: publish the winter snow removal plan",
  what: "One notice from the board or manager to every owner setting out how snow is handled this season: which areas the association clears, who does the work, when plowing starts, the timing owners can expect, salt and ice, where to report a missed area, and the season it covers. Only what the sender enters goes in.",
  example: "I'm the secretary on our Ohio HOA board and every fall owners ask us when snow gets plowed and who shovels the walks. The association plows the streets and the common sidewalks once there are two inches down, usually within four hours after the snow stops, and owners clear their own front walk and steps. Our contractor salts the common walks after plowing. I want one notice to go out to all owners before the season starts.",
  pickNote: "Only when a board member or manager wants to tell every owner how snow will be handled this season. Not for one owner whose driveway or walk was missed, or who wants the association to start clearing something it does not clear (that owner writes to the board with repair or owner-request), and not for a welcome letter to a new owner (board-welcome-letter).",
  audience: "board",
  card: { group: "board", button: "Write the snow notice", text: "Owners ask every fall whether and when snow gets plowed and who clears the walkways. Send one notice to all owners: the areas the association clears, who does the work, when plowing starts, the timing to expect, salt and ice, and where to report a missed area." },
  steps: [
    { title: "Fill in only what the board decided", text: "Which areas the association clears, who does the work, when plowing starts, the timing owners can expect, salt and ice, and where to report a missed area. Anything you leave blank is left out of the notice." },
    { title: "The plan, not the law", text: "The notice cites no law and invents no rules. It says plainly that it does not change the governing documents and does not decide who is responsible if someone is hurt on snow or ice." },
    { title: "One notice, and a record of it", text: "Send it from your own email to the owner list and keep the copy: it is dated proof of what every owner was told before the season, which is what you need when someone says later that the plan was never published." },
  ],
  recipient: "Every owner's email (your owner list)",
  fields: [
    { key: "areas", kind: "choices", label: "Which areas does the association clear? (tick all that apply)", about: "every area the association itself clears, only the ones the board decided on", options: choicesOf(SNOW_AREAS), required: true, ask: "Which areas does the association clear: the streets, parking areas, driveways, common walkways, the walkway to each home, steps, or the mailbox area?" },
    { key: "whoClears", kind: "text", label: "Who does the work (e.g. the association's snow contractor)", about: "who does the clearing for the association, such as its contractor or the manager's crew, if said" },
    { key: "clearOrder", kind: "text", label: "The order areas are cleared in (e.g. main roads first, then driveways)", about: "the order the association clears areas in, if said", more: true },
    { key: "ownersClear", kind: "text", long: true, label: "What each owner clears themselves (e.g. your own front walk and steps)", about: "what owners are responsible for clearing themselves, only as the sender stated it" },
    { key: "trigger", kind: "text", label: "When plowing starts (e.g. once there are two inches down)", about: "the trigger for plowing, such as a snow depth, if said" },
    { key: "timing", kind: "text", label: "The timing owners can expect (e.g. within four hours after the snow stops, or by 7 am)", about: "when owners can expect the work to be done, if said" },
    { key: "salting", kind: "text", long: true, label: "Salting and ice (e.g. common walks are salted after plowing)", about: "the salting and ice rules the board decided on, if said" },
    { key: "moveCars", kind: "text", label: "What owners should do while the crew works (e.g. move cars off the street)", about: "what owners should do while the crew is clearing, if said", more: true },
    { key: "report", kind: "text", exact: true, label: "Where to report a missed area (an email or phone)", about: "where owners report a missed area, if said" },
    { key: "season", kind: "text", label: "The season this covers (e.g. November 1 through March 31)", about: "the season the plan covers, if said" },
    { key: "extra", kind: "text", long: true, label: "Anything else owners should know", about: "anything else the sender wants owners to know about snow this season", more: true },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Secretary or Community Manager)", about: "the sender's role, if said" },
  ],
  subject: "Snow removal plan for this winter",
  watch: false,
  letter: (a) => boardSnowPlanLetter({ ...a, ...lists(a, "areas") }),
};
