import { boardSnowPlanLetter, SNOW_AREAS } from "@/workers/gmail/board-snow-plan.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：入冬前把这一季的扫雪安排一次发给全体业主（2026-12-20，网页访客请求 #14，俄亥俄州的一位董事；board-welcome-letter 和 board-dues-notice 都接不住）。
// 栏位顺序照董事会自己定的顺序走：先分清哪片地面归谁，再说什么时候动工、撒盐化冰，最后是漏扫了找谁。请求来自俄亥俄，但信里没有一句和州有关，所以不限州、也不引任何法条。
export const boardSnowPlan: FeatureManifest = {
  id: "board-snow-plan",
  title: "You are on the board: publish this winter's snow removal plan",
  what: "One notice from the board or its manager to all owners before winter: which areas the association clears and which ones owners clear themselves, who does the work, what starts plowing, how soon the snow is cleared, salt and ice, where to report a missed area and which season it covers. Only what the board decided goes in.",
  example: "I'm on the board at Maple Ridge HOA and want to send every owner our snow plan for this winter, November 15 through March 31. The association clears the roads, the shared parking areas and the common walks; owners clear their own walkways and front steps. Our contractor is Northside Property Services, plowing starts once two inches have fallen, and the areas we clear are normally done within four hours after the snow stops. Roads are salted after plowing and there are salt bins by the clubhouse for owners. Missed areas go to our manager at snow@mapleridgehoa.org. Please keep cars off the roads while the plow is out. I'm the board president.",
  pickNote: "Only when a board member or manager wants to tell all owners how snow will be handled this season. Not an owner complaining that their area was not plowed or that a plow caused damage, and not for dealing with the snow contractor itself.",
  audience: "board",
  card: { group: "board", button: "Write the snow plan notice", text: "Owners ask every fall whether and when the snow gets plowed and who clears the walkways. Send one notice: the areas the association clears, the ones owners clear, who does the work, what starts plowing, how soon, salt and ice, and where to report a missed area. Only what you enter goes in." },
  steps: [
    { title: "Say which areas belong to whom", text: "Tick the areas the association clears and the ones owners clear at their own home. An area ticked on both lists is shown once, as the association's." },
    { title: "Add what the board decided", text: "What starts plowing, how soon the snow is cleared, salt and ice, and where owners report a missed area. Anything the board has not decided is left blank and left out." },
    { title: "Send it to all owners and keep a copy", text: "Send it from the board's own email to the owner list and copy the association's address, so there is a dated record of what owners were told. It cites no law and invents no rules." },
  ],
  recipient: "Owner list email (the address you use to reach all owners)",
  fields: [
    { key: "season", kind: "text", label: "Which season this covers (e.g. November 15 through March 31)", about: "the season the plan covers, if said" },
    { key: "associationClears", kind: "choices", label: "Areas the association clears", about: "which areas the association clears, every one that applies", options: choicesOf(SNOW_AREAS) },
    { key: "ownerClears", kind: "choices", label: "Areas owners clear at their own home", about: "which areas each owner clears themselves, every one that applies", options: choicesOf(SNOW_AREAS) },
    { key: "contractor", kind: "text", exact: true, label: "Who does the association's snow work (e.g. our contractor, Northside Property Services)", about: "who does the association's snow work, as said", more: true },
    { key: "trigger", kind: "text", label: "What starts plowing (e.g. once two inches have fallen)", about: "the trigger for plowing such as a snow depth, if said" },
    { key: "timing", kind: "text", label: "How soon owners can expect it (e.g. within four hours after the snow stops, or by 7 am)", about: "the expected timing of clearing, if said" },
    { key: "priority", kind: "text", label: "What is cleared first in a heavy storm", about: "which areas are cleared first in a heavy storm, if said", more: true },
    { key: "salt", kind: "text", long: true, label: "Salting and ice, one per line (e.g. roads are salted after plowing; salt bins are by the clubhouse)", about: "the salting and ice rules, only as the board stated them" },
    { key: "duringPlowing", kind: "text", label: "What owners should do while the plow is out (e.g. keep cars off the roads)", about: "what owners should do during plowing, if said", more: true },
    { key: "updates", kind: "text", label: "Where storm updates are posted (a website, group text or email list)", about: "where storm updates are posted, if said", more: true },
    { key: "report", kind: "text", exact: true, label: "Where to report a missed area (an email or phone)", about: "where owners report a missed area, as said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President or Community Manager)", about: "the sender's role, if said" },
  ],
  subject: (a) => `Snow removal plan${typeof a.season === "string" && a.season.trim() ? `: ${a.season.trim()}` : " for this winter"}`,
  watch: false,
  letter: (a) => boardSnowPlanLetter({ ...a, ...lists(a, "associationClears", "ownerClears") }),
};
