import { boardSnowPlanLetter, OWNER_AREAS, SNOW_AREAS } from "@/workers/gmail/board-snow-plan.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：入冬前把本季除雪安排一次发给全体业主（2026-12-20，网页聊天里一位俄亥俄州董事提的）。
// 现有功能都接不住：board-welcome-letter 是新业主欢迎信，board-dues-notice 是催缴，repair 是业主催协会修东西。
// 栏位顺序照董事会做决定的顺序：先管哪一季，再协会扫哪儿、谁扫，然后业主自己扫哪儿，最后开扫标准、时间、融冰和漏扫找谁。
// 各州（含俄亥俄）的冰雪清除与便道责任没有读过条文，所以这封信不引任何法条、不写谁有法律义务，只写董事会定下的安排。
export const boardSnowPlan: FeatureManifest = {
  id: "board-snow-plan",
  title: "You are on the board: publish the winter snow removal plan",
  what: "One notice from the board or its manager to all owners before winter: which areas the association clears, who does the work, how much snow starts the plowing, when owners can expect it, how salt and ice are handled, what each owner clears themselves, and where to report an area that was missed. Only what the board decides goes in.",
  example: "I'm on the board and every fall owners ask us about snow. This season runs November 15 through March 31. Our contractor clears the community roads, the parking areas and the common walkways, and plowing starts once snow reaches two inches, usually within a few hours after the snow stops. The contractor salts the roads; owners salt their own steps. Owners clear their own driveway, the walkway to their front door and their own steps. If an area is missed, owners can email the board. Please move cars off the roads before the plow comes.",
  pickNote: "Only when a board member or manager wants to tell all owners how snow and ice will be handled this season. Not for an owner whose snow was never cleared (that is repair), not a welcome letter (board-welcome-letter) and not about money (board-dues-notice).",
  audience: "board",
  card: { group: "board", button: "Write the snow notice", text: "Owners ask every fall whether the snow gets plowed and who clears the walkways. Write one notice to all owners: the areas the association clears, who does the work, how deep the snow has to be, when to expect the plow, salt and ice, what each owner clears, and where to report a missed area. Only what you enter goes in." },
  steps: [
    { title: "Write down what the board decided", text: "Tick the areas the association clears and the areas each owner clears, then fill in who does the work, how much snow starts the plowing, when owners can expect it and how salt and ice are handled. An area belongs on one list only." },
    { title: "Nothing made up, nothing promised", text: "The letter uses only what you enter, and anything left blank is left out. It cites no law and says nothing about who is responsible under state rules or your documents, because that is for the board and its documents to settle. Where you give a depth or a time, it adds that a long storm can push it back." },
    { title: "Send it to all owners and keep the copy", text: "Read it over, change what you like, and send it from your own email to the owner list. Your sent folder is the dated copy for the record." },
  ],
  recipient: "Owner email list (or your own address with the owners in bcc)",
  fields: [
    { key: "season", kind: "text", label: "The season this covers (e.g. November 15 through March 31)", about: "the season or dates the plan covers, if said" },
    { key: "clears", kind: "choices", options: choicesOf(SNOW_AREAS), label: "What the association clears (tick all that apply)", about: "the areas the association itself clears; an area goes on this list or the owners' list, not both" },
    { key: "who", kind: "text", exact: true, label: "Who does the association's clearing (e.g. a contractor the association hires)", about: "who does the association's snow work, as said; do not guess a company name" },
    { key: "ownerClears", kind: "choices", options: choicesOf(OWNER_AREAS), label: "What each owner clears themselves (tick all that apply)", about: "the areas each owner clears themselves" },
    { key: "trigger", kind: "text", label: "How much snow starts the plowing (e.g. 2 inches)", about: "the snow depth or other trigger that starts plowing, if said" },
    { key: "timing", kind: "text", label: "When owners can expect it (e.g. after the snow stops, or by 7 am)", about: "when the clearing is expected to happen, if said" },
    { key: "ice", kind: "text", long: true, label: "Salt and ice (who salts what, and when)", about: "how salting and ice are handled, only as the sender stated it" },
    { key: "report", kind: "text", exact: true, label: "Where to report an area that was missed (an email or phone)", about: "where owners report a missed area, as said" },
    { key: "ownerSteps", kind: "text", long: true, label: "Anything owners should do, one per line (e.g. move cars off the roads before the plow comes)", about: "what the sender asks owners to do so the crew can work, only as the sender stated it", more: true },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President or Community Manager)", about: "the sender's role, if said" },
  ],
  subject: (a) => (typeof a.season === "string" && a.season.trim() ? `Snow removal plan for ${a.season.trim()}` : "Winter snow removal plan"),
  watch: false,
  noAsks: true,
  letter: (a) => boardSnowPlanLetter({ ...a }),
};
