import { CHANGES, changeRequestJointItems, changeRequestLetter, deemedNo, waitingContractorLetter, wrongWorkLetter } from "@/workers/gmail/change-request.mjs";
import { askNeighborNote } from "@/workers/gmail/shared-spot.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 申请批准修改自己的单元（2026-12-16，覆盖地图缺口四：空调、太阳能、烘干机排气、网线、安全纱窗）。没有后台流程：业主从自己的邮箱发给董事会和物业。残疾相关的需要多一段联邦公平住房法；加州多一段 §4765（读过原文）。
// 页面上给人看的选项文字（信里的写法在 change-request.mjs 的 CHANGES，编号相同）。
const LABELS: Record<string, string> = {
  ac: "Air conditioner",
  solar: "Solar panels",
  skylight: "Skylight or sun tunnel",
  dryer: "Dryer vent",
  vent: "Other vent on an outside wall or roof",
  gutter: "Gutter",
  internet: "Internet or cable line",
  screens: "Security screens or doors",
  fence: "Fence",
  shed: "Shed, workshop or other outbuilding",
  roof: "Roof repair or replacement",
  interior: "Inside my home (floors, paint, kitchen, bath)",
  exterior: "Exterior change (paint, windows, doors, landscaping)",
  animal: "Assistance animal (exception to the pet rules)",
  service: "A rule or service adjusted because of a disability (trash bins, a parking space, more time)",
  other: "Something else",
};

// 师傅或供货商已经在等的（2026-12-23，1kjbds8：水管工把软水机买好了，协会一周没回音）。
const waitingNote = (a: Answers) => {
  const wrong = wrongWorkLetter(texts(a, "wrongBy", "details", "name", "home"));
  if (wrong) return { title: "To the contractor who installed the wrong thing", recipient: "Your contractor", subject: "What was installed is not what I ordered", body: wrong, watch: false };
  const body = a.built === true ? null : waitingContractorLetter(texts(a, "waitingFor", "details", "denied", "name", "home"));
  return body ? { title: "To the contractor who is waiting", recipient: "Your contractor or supplier", subject: "The approval is not here yet: can you hold this?", body, watch: false } : null;
};

export const changeRequest: FeatureManifest = {
  id: "change-request",
  title: "Get a change to your home approved",
  what: "Ask the board to approve (or to reconsider a denial of, to answer a request it has ignored, or to stand by an approval an earlier board gave) a fence, a shed or workshop, an exterior change, floors or other work inside the home, an air conditioner, solar panels, a dryer vent, an internet line, a roof, security screens or an assistance animal, including when something is broken and cannot wait. Also when a disability means a rule must bend or a service must change (trash bins, a parking space, more time), or the HOA fines or charges for that.",
  example: "I'd like approval to install a 2-ton ductless mini-split condenser on the back wall of my home at 55 Sunset Ridge in Fairhope, Alabama. I applied on March 3 and haven't received a decision yet. Until the board decides, I'd like to use a window unit in the back bedroom, which I can remove within 24 hours if needed. My name is Patrice Greene, 55 Sunset Ridge, Sunset Ridge Homeowners Association.",
  pickNote: "Also when a neighbor needs a rule to bend because of a disability and the person asks for them. Otherwise only for a change they want to make now or a request now pending or just denied, or work the association approved and a new board wants removed; a long history of past refusals or uneven treatment with nothing pending is records (the written standards) or equal-enforcement, not this.",
  audience: "owner",
  order: 210,
  card: { group: "approvals", button: "Get a change approved", text: "A fence, an air conditioner, solar panels, a dryer vent, an assistance animal? Ask the board in writing, and ask for a decision with reasons by a date. If you need it because of a disability, we add the accommodation request the Fair Housing Act covers." },
  steps: (a) => {
    const state = a.change === "interior" ? "" : a.state;
    return [
      { title: "Ask in writing", text: "Describe the change, ask for a written decision by a date, and ask how the board reviews requests like this." },
      { title: state === "California" ? "A written decision, with reasons" : state === "Florida" ? "Florida: a denial must name the rule" : state === "Texas" ? "Texas: a denial can be appealed to the board" : "If it says no", text: state === "Texas" ? "For a property owners' association of more than 40 lots (Property Code chapter 209): a denial must come in writing with its basis in reasonable detail, you can ask for a hearing within 30 days, and the board must hold it within 30 days of your request. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): the committee can only review what the declaration or published guidelines let it review, must apply the standards equally, and a denial must say in writing which rule it relied on and which part of your plan does not conform. We cite it. Condominiums fall under a different chapter that we have not cited." : state === "California" ? "California requires the board to decide in good faith, in writing, with reasons, and to reconsider at an open meeting if you ask." : "Ask for the reasons in writing and how to ask the board to reconsider." },
      ...(a.disability === true || a.change === "animal" || a.change === "service" ? [{ title: "Still no, or no answer? A free fair housing complaint", text: "HUD takes it online, and it must be filed within one year. Attach the letter and any reply. The household it concerns files it; someone else can help fill it in.", href: "https://www.hud.gov/reporthousingdiscrimination" }] : []),
    ];
  },
  covers: (a) => [
    ...(a.approval && !a.denied ? [/\bapprov\w*[^.]{0,90}\b(?:valid|stands?|still|honou?r\w*|in effect|expired?|withdraw\w*)\b/i, /\bhonou?r\w*[^.]{0,60}\bapprov/i] : []),
    // 被拒的信第一条就问依据哪条、哪里不合，也已经要书面决定和理由、别家怎么批的；网站再想到就不重复（1fsl4a0 同一封信各要了两遍）。
    ...(deemedNo(a.limit) ? [/\b(?:deemed|treated as|considered|pending)\b/i] : []),
    ...(a.permit === true ? [/\b(?:city|county|permit)\b[^.]{0,60}\bletter\b|\bletter\b[^.]{0,60}\b(?:city|county|permit)\b/i] : []),
    ...(a.denied ? [/^(?:please |tell (?:me|us) )?(?:which|what) (?:exact )?(?:section|rule|provision|guideline)\b/i, /\bwhy (?:was|were|did|is)\b[^.]{0,60}\b(?:denied|den(?:y|ial)|refused?|rejected)\b/i, /\bwritten (?:decision|denial|answer)\b/i] : []),
    ...(a.noStandards === true ? [/^(?!.*\bcontractors?\b).*\b(?:specifications?|standards|guidelines)\b/i] : []),
  ],
  recipient: "Board and manager emails",
  fields: [
    // 没说州也照样出信，只是不带州法：读帖 2026-12-23（107ta7y）网站为了等州，信没写出来，却说“信在屏幕上了”。
    { ...STATE, required: false, ask: undefined },
    { key: "change", kind: "choice", label: "What do you want to change?", about: "what the owner wants to change; animal only when asking to be allowed to keep the animal itself, service when a disability means a rule must bend or a service must change (bins brought in, a reserved parking space, more time after surgery); other for building work a disability or the animal needs, such as a ramp", options: choicesOf(Object.fromEntries(Object.keys(CHANGES as Record<string, unknown>).map((k) => [k, LABELS[k] ?? k]))), required: true, ask: "What do you want to change: a fence, a shed, an exterior change, an air conditioner, solar panels, a skylight, a dryer vent, an internet line, a roof, security screens, an assistance animal, or something else?" },
    { key: "disability", kind: "check", label: "I need this because of a disability or medical condition. Add a reasonable accommodation request.", about: "true if the owner says it is needed because of a disability" },
    { key: "person", kind: "text", label: "Optional: who has the disability, if not you (e.g. my son)", about: "the household member with the disability, as my son or my mother; leave out if it is the sender", when: (a) => a.disability === true || a.change === "animal" || a.change === "service" },
    // 替邻居开口（2026-12-23，1la2iwr）：先出一张条子问她愿不愿意，她点头才寄给董事会。
    { key: "forNeighbor", kind: "check", label: "I am asking for a neighbor, not for myself.", about: "I am asking for a neighbor, not for myself.", when: (a) => a.disability === true || a.change === "animal" || a.change === "service" },
    { key: "theirHome", kind: "text", label: "Your neighbor's unit, if you know it", about: "Your neighbor's unit, if you know it", when: (a) => a.forNeighbor === true },
    { key: "details", kind: "text", label: "What you plan to do (e.g. a ductless mini-split on the back wall)", about: "only the work itself, short (a 6 by 8 foot greenhouse behind the house); what the rules say and what the board answered belong in the other fields" },
    { key: "sound", kind: "text", label: "For a hard floor: what its sound test shows (e.g. IIC 60 with the underlay)", about: "For a hard floor: what its sound test shows (e.g. IIC 60 with the underlay)", when: (a) => a.change === "interior" },
    { key: "applied", kind: "text", label: "Optional: when you applied (e.g. October 2)", about: "when the owner applied, if said" },
    { key: "approval", kind: "text", label: "Optional: when they approved it in writing, if they did (e.g. October 20)", about: "when the association approved it in writing, if it did" },
    { key: "takeBack", kind: "text", label: "If they approved it and now want it undone: what do they want? (e.g. remove the garden)", about: "If they approved it and now want it undone: what do they want? (e.g. remove the garden)", when: (a) => typeof a.approval === "string" && a.approval !== "" },
    { key: "common", kind: "check", label: "It is on the common area, or belongs to the association under the documents.", about: "true if the thing is on the common area or the documents say the association owns it (for example windows in some condominiums)", when: (a) => (typeof a.takeBack === "string" && a.takeBack !== "") || Boolean(a.codeBars) },
    { key: "silent", kind: "check", label: "I applied and have had no decision.", about: "true if the owner applied and the board or committee has not answered" },
    { key: "denied", kind: "text", label: "Optional: when they denied it, if they did (e.g. November 20)", about: "the date the association denied the request; if it was denied and no date is known, write yes; leave out if it was not denied" },
    { key: "why", kind: "text", label: "The reason they gave for saying no (e.g. nothing new may be visible outside)", about: "the reason the association gave for the denial, in a few words; leave out if none was given", when: (a) => typeof a.denied === "string" && a.denied !== "" },
    { key: "answer", kind: "text", long: true, label: "Your answer to that reason, or a change you would accept", about: "the person's own answer to that reason, or a change or compromise they would accept, in one or two sentences; only what they said", when: (a) => typeof a.denied === "string" && a.denied !== "" },
    { key: "told", kind: "text", label: "Optional: what a board member told you before you applied (e.g. the president texted that it would be no problem)", about: "what a director, officer or manager told the person informally before the request was decided, or told them later about an approval they hold (a director told me there was no application on file and to apply again), in one clause written as I or we (the president texted me that a metal shop would be no problem); leave out a written approval by the association, which goes in approval", when: (a) => (typeof a.denied === "string" && a.denied !== "") || Boolean(a.approval) },
    { key: "records", kind: "check", label: "They asked for my medical records or diagnosis.", about: "true if the association demands medical records, a diagnosis or proof of the disability before it will decide", when: (a) => a.disability === true || a.change === "animal" || a.change === "service" },
    { key: "fee", kind: "text", label: "Optional: what they want to charge you for it (e.g. $20 a week to bring the bins in)", about: "a fee or deposit the association wants for the disability accommodation, in the person's words; leave out if none", when: (a) => a.disability === true || a.change === "animal" || a.change === "service" },
    { key: "fined", kind: "check", label: "They are fining me over this.", about: "true if the association fines or threatens to fine the person over the very thing the disability prevents", when: (a) => a.disability === true || a.change === "animal" || a.change === "service" },
    { key: "urgent", kind: "text", label: "Optional: something is broken and cannot wait. What happens meanwhile? (e.g. the roof leaks into a bedroom)", about: "only if something is broken or getting worse while they wait for approval (no cooling or heat, a leak, a broken window or door): what is happening now, short" },
    { key: "built", kind: "check", more: true, label: "It is already done. I did not get approval first.", about: "true if the work was already done without approval, by the person or a contractor" },
    { key: "theirRoof", kind: "check", label: "It sits on or goes through a roof the association replaces or looks after.", about: "true if the work is on or through a roof (solar panels, a skylight, a vent) and the association replaces, maintains or insures that roof; the letter then offers to carry the cost of leaks and adds an agreement to sign", when: (a) => a.change !== "animal" && a.change !== "service" && a.change !== "interior" },
    { key: "started", kind: "check", label: "Work has started but is not finished (or only the outside part is left).", about: "true if the work is under way and the part that may need approval has not been done yet, or approved work was stopped midway; not when everything is finished", when: (a) => a.built !== true && (!a.approval || Boolean(a.takeBack)) },
    { key: "ruleText", kind: "text", more: true, label: "What your documents say needs approval (e.g. any exterior change visible from the street)", about: "the kind of change the governing documents say needs approval, as the owner described it, in a few words; leave out if not said" },
    { key: "asking", kind: "check", label: "I have not applied. I want to know what they would approve before I spend money.", about: "true if the person has not applied and wants to find out first what is allowed, how to go about it or whether to repair or replace; not when they are ready to apply", when: (a) => !a.applied && !a.denied && !a.approval && a.built !== true },
    { key: "noticed", kind: "check", label: "A notice from the association tells me to do this work.", about: "true if a violation notice or letter from the association demands the very work they now need approved (repaint, replace, repair)", when: (a) => !a.approval },
    { key: "copyHome", kind: "text", label: "Optional: a home here whose look you would copy (e.g. the paint at 14 Elm Street)", about: "a home in the community whose color, material or design the person is willing to copy exactly, with the address or description; only what they said", when: (a) => !a.approval },
    { key: "willMatch", kind: "check", label: "It will look the same as what is there now, but it is made to order, so I have no photo.", about: "true if the replacement (windows, a door, siding) is meant to match the existing one and the board doubts it or wants a photo that does not exist yet", when: (a) => !a.approval && a.built !== true },
    { key: "support", kind: "text", label: "Optional: owners who support it (e.g. 41 owners signed)", about: "how many other owners signed or said they support this request, if said", when: (a) => !a.approval },
    { key: "allows", kind: "text", more: true, long: true, label: "Optional: what your documents say that allows it (e.g. section 5.3 allows three-board fences)", about: "a provision in the declaration, bylaws or rules that the person says allows what they want, with the section if given and their wording; only what they said", when: (a) => !a.approval },
    { key: "differs", kind: "text", more: true, label: "If what was built differs from what they approved: how, and why (e.g. Austin stone, because the approved stone was sold out)", about: "how the finished work differs from what the association approved and why, in one clause; leave out if it matches", when: (a) => Boolean(a.approval) || a.built === true },
    { key: "wants", kind: "text", more: true, label: "Optional: what they now ask you to send (e.g. a cut sample of the underlayment)", about: "a further document or sample the association now asks for before it decides, in a few words", when: (a) => !a.approval },
    { key: "onList", kind: "check", label: "What I chose is on their current written list (colors, materials, styles).", about: "true if the color, material or style they asked for is on the association's current approved list", when: (a) => !a.approval },
    { key: "alternatives", kind: "text", label: "Optional: other choices you would be happy with (e.g. two navy blues that go with the approved grays)", about: "other colors, materials or designs the person would accept instead, with names; only what they said", when: (a) => !a.approval },
    { key: "noStandards", kind: "check", more: true, label: "They will not tell me what the standards are.", about: "true only if the owner could not get the written standards, sizes, colors or specifications, or was told to just apply and see" },
    { key: "noRule", kind: "check", more: true, label: "I read our documents and found no rule against it.", about: "true if the owner says they read the CC&Rs, bylaws or rules and nothing in them bans or mentions this change" },
    { key: "similar", kind: "text", more: true, label: "Similar changes others already have (e.g. the same unit at 12 and 18 Elm Street)", about: "similar changes that other homes in the community already have, with addresses if given" },
    { key: "limit", kind: "text", more: true, label: "The time your documents give them to decide (e.g. 30 days after a complete application, section 7.2)", about: "the time limit for deciding that the owner found in the governing documents or on the application form, with the section if given; leave out if they have not found one" },
    { key: "toldTime", kind: "text", label: "Optional: what they told you about the time (e.g. the board has 60 days)", about: "what the association or manager said about how long the decision takes, in a few words (the board has 60 days); leave out if they said nothing", when: (a) => !a.denied && !a.approval },
    { key: "permit", kind: "check", label: "The city or county needs the association's approval letter before it gives me a permit.", about: "true if a permit office will not issue the permit without a letter or approval from the association" },
    { key: "developer", kind: "check", label: "The developer or builder still controls the association, or the neighborhood is not finished.", about: "true if homes are still being built or the documents say the Declarant or developer approves plans" },
    { key: "waitingFor", kind: "text", label: "Is a contractor or supplier already waiting? What have they done so far? (e.g. the plumber has bought the unit)", about: "only if a contractor or supplier is already hired or waiting for the approval: what they have done or bought so far, one short sentence", when: (a) => a.built !== true },
    { key: "anyOk", kind: "check", more: true, label: "I will take any color or product they approve. They just will not name one.", about: "true if the person says they would accept whatever the association approves and it still has not said what that is", when: (a) => !a.approval },
    { key: "badTest", kind: "text", more: true, long: true, label: "Hard floor: if the sound rating they ask for cannot be reached in your building, why? (e.g. the test was for a concrete floor, ours is wood)", about: "why the required sound rating does not fit the building or cannot be met, as said by a maker or consultant", when: (a) => a.change === "interior" && !a.approval },
    { key: "wrongBy", kind: "text", more: true, label: "If your contractor installed the wrong thing: what was ordered and what is there? (e.g. charcoal shingles ordered, brown installed)", about: "only when a contractor installed something different from what the person ordered: what was ordered and what was installed, a short phrase", when: (a) => !a.approval },
    { key: "noBoard", kind: "check", more: true, label: "The board does not exist yet (a new community still run by the builder).", about: "true if the association or its board has not been created yet and nobody but the builder or developer can approve", when: (a) => !a.approval },
    { key: "permitFirst", kind: "check", more: true, label: "They want the city or county permit before they decide.", about: "true if the association refuses to decide until the owner already has the city or county permit; the opposite of permit", when: (a) => !a.approval && a.permit !== true },
    { key: "codeBars", kind: "text", more: true, long: true, label: "Optional: the only product they allow can no longer be used or found. Why? (e.g. aluminum windows do not meet the energy code)", about: "why the product or material the association requires cannot be found, bought or legally installed any more, a short sentence, only what the person said", when: (a) => !a.approval },
    { key: "decider", kind: "text", more: true, label: "Optional: if someone with a personal stake decided it: who? (e.g. the president, who is also the neighbor who objects)", about: "only when the person who decided or pushed the denial has a personal stake: who they are and what the stake is, neutral words", when: (a) => !a.approval },
    { key: "privatePart", kind: "text", more: true, label: "Optional: drawings you would rather not hand over (e.g. the interior floor plan and framing)", about: "the part of the plans or documents the association asked for that the person does not want to share" },
    { key: "reviewCost", kind: "check", more: true, label: "They say reviewing it would cost the association money (an architect, an attorney).", about: "true if the association refused or hesitated because it would have to pay a professional to review the request", when: (a) => !a.approval },
    { key: "sameAgain", kind: "check", more: true, label: "I only want to put back what was there, in the same color and material.", about: "true if the work only restores the same look after damage, graffiti or wear and the association still wants an application", when: (a) => !a.approval },
    { key: "appFee", kind: "text", more: true, label: "Optional: a fee they want for the application (e.g. $50 to the management company)", about: "the application or review fee they asked for and who gets it", when: (a) => !a.approval && a.disability !== true },
    { key: "closingOn", kind: "text", more: true, label: "If you are still buying this home: when do you close? (e.g. October 29)", about: "the closing date, only if the person has not become the owner yet", when: (a) => !a.approval },
    { key: "pending", kind: "text", more: true, long: true, label: "Optional: several requests? List each with its date and answer (e.g. windows, March 3, denied; paint, April 10, no answer)", about: "each separate application the person made with its date and the answer or no answer; only when there is more than one", when: (a) => !a.approval },
    { key: "interim", kind: "text", label: "Optional: what you want to do until they decide (e.g. keep my window unit in my bedroom)", about: "what the owner wants to do until the board decides, if said: a short phrase that completes 'whether I may ...', starting with a verb (use a portable unit in the bedroom)" },
    ...SIGN,
  ],
  // 先开工的，拆掉重做比等更贵；几个州的法要知道州才写得进信。
  note: (a) => {
    const said = [a.forNeighbor ? "Ask your neighbor first with the note below. Send this letter to the board only after they say yes." : "", a.denied && !a.built && !a.approval ? "Do not let a contractor start until the board approves in writing, even if the time they had has run out." : "", a.told && !a.approval ? "One director's message is usually not an approval by itself. Attach it to the letter anyway." : "", a.similar && !a.disability ? "The homes you list may get letters too. Tell those neighbors first, or describe the work without addresses." : "", a.theirRoof && a.disability && !a.approval ? "The board may answer that a lamp or something else inside would do. Ask the doctor's letter to say why it would not." : "", a.theirRoof && !a.approval ? "The agreement under the letter is an offer. Read it before you send it: it makes leaks at the openings yours." : "", a.developer && !a.approval ? "While the developer still controls the association, the developer usually decides. Send this to the builder's sales office as well as the manager." : "", deemedNo(a.limit) && !a.denied && !a.approval ? "Your documents count silence as a no. The letter does not repeat that line; it asks for a real decision and, if they already count it as a no, a second look at the same plans." : "", a.state ? "" : "California, Florida and Texas have laws on how these requests are decided: choose your state and the letter adds what applies."].filter(Boolean);
    return said.length ? said.join(" ") : null;
  },
  joint: (a) => changeRequestJointItems({ ...texts(a, "change", "similar", "codeBars"), ...checks(a, "noStandards", "disability"), denied: Boolean(a.denied) }),
  subject: (a) => a.takeBack && a.approval ? "Request: confirm the approval already given" : a.asking === true && !a.applied && !a.denied && !a.approval && a.built !== true ? "Question before I apply for a change to my home" : a.records === true && !a.details && (a.change === "service" || !a.change || a.change === "other") ? "Your request for medical records" : "Request to approve a change to my home",
  // 不设默认选项：原来默认“空调”，用户没说要改什么时，网站 AI 会替他向董事会申请空调（2026-12-23 实测）。没选就写“我家的一处改动”。
  letter: (a) => changeRequestLetter({ ...a, change: typeof a.change === "string" && a.change ? a.change : "other", ...checks(a, "disability", "silent", "noStandards", "noRule", "built", "records", "fined", "common", "permit", "developer", "forNeighbor", "theirRoof", "started", "onList", "asking", "noticed", "willMatch", "noBoard", "permitFirst", "reviewCost", "sameAgain", "anyOk") }),
  second: (a) => a.forNeighbor === true && (a.disability === true || a.change === "animal" || a.change === "service")
    ? { title: "Send this first: a note asking your neighbor", recipient: "Your neighbor (or print it and hand it over)", subject: "A letter I could send for you", body: askNeighborNote(texts(a, "details", "name", "home")), watch: false }
    : waitingNote(a),
};
