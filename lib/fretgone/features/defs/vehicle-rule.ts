import { VEHICLE_KINDS, vehicleRuleLetter } from "@/workers/gmail/home-rules.mjs";
import { vehicleLaw, vehicleLawNote } from "@/workers/gmail/work-vehicle.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, type Answers, type FeatureManifest } from "../types";

// 车辆规则纠纷（2026-12-18，车轮先碾后做）：工作卡车、房车、船、拖车、不能开的车停在自己家。没有后台流程。
// 佛州独栋、犹他、明尼苏达不许协会禁普通工作车；亚利桑那、内华达、科罗拉多、新泽西、伊利诺伊和佛州公寓只护警车、消防、急救或公用事业的车（2026-12-23 查遍 56 个辖区，work-vehicle.mjs）。
// 用得上时，信里引那条法，请协会撤销，并请它一起告诉收到同样通知的邻居；别的州照旧只要规则原文、定义和对别人怎么执行。
const mistaken = (a: Answers) => a.kind === "mistaken";

export const vehicleRule: FeatureManifest = {
  id: "vehicle-rule",
  title: "The HOA objects to your truck, RV, boat or trailer",
  what: "The HOA says your work truck, commercial vehicle, RV, boat, trailer or a car that does not run cannot be parked at your home: ask in writing for the exact vehicle rule and its date, how it defines that type of vehicle, how it was applied to others, and whether screening, a time limit or a permit would let it stay. If they call an ordinary passenger van, pickup or SUV commercial, an RV or oversized, even after a hearing: ask the board to look at the vehicle and its papers, decide again in writing under the rule's own words, say what change would settle it, and let it stay meanwhile. If nobody objected for years, the letter also asks the board to change the rule and to hold enforcement until that is decided. Some states do not let an association ban an ordinary work vehicle, or a police, fire or utility vehicle, at home; there the letter cites that law and asks for the objection to be withdrawn, for them and for neighbors who got the same notice.",
  example: "My HOA sent me a notice that my Ford F-250 with my company logo is a commercial vehicle and cannot be parked in my driveway. I am on call for my job and need it at home, and I could park it behind the side gate. I'm Marcus Hill, 48 Cedar Court, Cedar Ridge HOA.",
  pickNote: "When the dispute is about what kind of vehicle may be kept at the person's own home or driveway. A ban on parking on a public street, a towing charge, and the person's assigned space each have their own tool, and those come first when they fit.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your vehicle", text: "A work truck, RV, boat or trailer the HOA says cannot stay? Ask for the exact rule, how it defines your vehicle, and what would let it stay." },
  steps: (a) => mistaken(a) ? [
    { title: "Send the letter with two photos", text: "One of the side and one of the inside, plus the page of the title or insurance card that names the vehicle type. Cover the numbers." },
    { title: "Show the vehicle", text: "Offer a time when a director can walk around it with you. A decision made after looking is easier for the board to change." },
    { title: "Find the other owners", text: "Anyone with a tall van, a pickup or a camper van can be told the same thing next. “Do it together with your neighbors” gathers their names behind the request for a written test.", href: "/#group-action-preview" },
    { title: "When they answer", text: a.state === "California" ? "If the board still says no, meet the director it names. In California the association cannot refuse that meeting. Get what you agree on in writing, signed by both." : "If they name one feature, change it and ask for the yes in writing. If they still say no without naming one, bring the written test to the next meeting." },
  ] : [
    { title: "Ask how the rule defines it", text: "Rules about commercial or recreational vehicles often turn on weight, length or signage. The letter asks which test your vehicle is said to meet." },
    { title: "Ask how others are treated", text: "It asks for the rule's date and how it was applied to similar vehicles at other homes." },
    { title: "Offer a way to keep it", text: "Say where and when you would park it. The letter asks for no fine or tow until they answer. If your state protects this kind of vehicle, the letter cites that law and asks the board to withdraw." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What kind of vehicle?", about: "work if a work truck or commercial vehicle; rv if an RV or camper; boat if a boat or trailer; inoperable if a car that does not run or is unregistered; other otherwise", options: choicesOf(VEHICLE_KINDS as Record<string, string>) },
    { key: "vehicle", kind: "text", label: "The vehicle (e.g. a Ford F-250 with my company logo)", about: "the vehicle, short", required: true, ask: "What vehicle is it?" },
    // 新栏位给 AI 的说明直接用页面上的字，不另写一套。
    { key: "calledAs", kind: "text", label: "What they call it (e.g. a commercial vehicle)", about: "What they call it (e.g. a commercial vehicle)", when: mistaken },
    { key: "proof", kind: "text", long: true, label: "What shows it is an ordinary vehicle (e.g. the title says passenger, it has windows and five seats, no signs or tools)", about: "What shows it is an ordinary vehicle (e.g. the title says passenger, it has windows and five seats, no signs or tools)", when: mistaken },
    { key: "ruled", kind: "check", label: "The board already decided this, at a hearing or in writing.", about: "The board already decided this, at a hearing or in writing.", when: mistaken },
    { key: "where", kind: "text", label: "Where you park it (e.g. in my driveway)", about: "where the vehicle is parked, short, starting with in, on or at" },
    { key: "why", kind: "text", label: "Why you need it there (optional)", about: "why the person needs the vehicle at home, if said" },
    { key: "offer", kind: "text", label: "What you propose (optional)", about: "what the person offers so the vehicle can stay, if said" },
    { key: "tolerated", kind: "text", label: "Parked there for years without objection? Say how long (optional)", about: "only if the vehicle was parked there for a long time and the association did not object: how long and through whom, as a full sentence in the first person (I have parked it here for ten years, under two earlier management companies, and nobody objected)" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; some states protect work or emergency vehicles)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => typeof a.state === "string" && vehicleLaw(a.state) !== vehicleLaw(a.state, true) },
    ...SIGN,
  ],
  subject: (a) => (mistaken(a) ? "Please look at my vehicle again: it is an ordinary vehicle" : "Request: the vehicle rule applied to me"),
  joint: (a) => (mistaken(a) ? ["Put a short written test for which vehicles count as commercial, recreational or oversized on the agenda of the next board meeting, and send it to every home.", "Until owners have that test, let ordinary vans, pickups and SUVs that residents already park here stay."] : null),
  letter: (a) => vehicleRuleLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "condo", "ruled") }),
  note: (a) => vehicleLawNote({ state: typeof a.state === "string" ? a.state : "", condo: a.condo === true, kind: typeof a.kind === "string" ? a.kind : "" }),
  lawSwept: true,
};
