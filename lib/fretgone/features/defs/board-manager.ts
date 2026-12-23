import { boardManagerLetter, MANAGER_KINDS, managerSecond } from "@/workers/gmail/board-manager.mjs";
import { endNote } from "@/workers/gmail/manager-law.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 董事会这一侧：写给管理公司（2026-12-18，读董事没办成的帖子发现；车轮先碾后做）。业主对管理公司不满另有 management-company（那封是写给董事会的）。不引法条。
// 2026-12-23（r/HOA 1kgy1yi，内华达新公寓，业主刚接手董事会，还在用开发商当初找的公司，经理走了，不知道怎么换、怕旧公司不配合）：
// 网站当时直接写了一封不续约通知，可他还没挑新公司、董事会也没表决。加了“想换”：先要合同、账和账号清单，另一份同样的问题发给每家想请的公司。
// 换成了才算完：每一户都知道钱往哪交（自动付款不会自己跟着走），所以结束和交接两种多一封给每一户的信。
// 开发商当初签的合同，不少州业主选出的董事会可以不付违约金提前结束；旧公司几天内要交还记录也有法条（manager-law.mjs，56 个辖区查过）。
// 银行只认物业、不认董事会的（1xg38il）：一封给银行，一封给物业，接在“取回银行权限”的会议文件后面。
// 准备金和保证金是开发商的事，物业答不了：另有一种写给开发商，第二封问收着保证金的政府部门。
// 另要一笔钱、抽理赔款几成的（1hr8db6，麻州公寓）：一封问物业合同条款、做什么、按小时多少、跟保险公司谈赔款的人有没有执照（claim-fee.mjs，56 个辖区读过）；
// 一封给协会的保险经纪，让董事会自己接上理赔员。以前只能选“没做好”，信里要的是整改计划，对不上。
const ending = (a: Answers) => a.kind === "nonrenew" || a.kind === "handover";
const facts = (a: Answers) => ({ ...texts(a, "kind", "bank", "company", "problems", "endDate", "clause", "successor", "payFrom", "homes", "state", "hoaName", "name", "role"), condo: a.condo === true, builderSigned: a.builderSigned === true, claim: a.claim === true, alone: a.alone === true });
export const boardManager: FeatureManifest = {
  id: "board-manager",
  title: "You are on the board: manage or change your management company",
  what: "From a board member to the management company, the builder, or former directors who will not hand over bank access and records. Thinking about switching: get the contract, the money and the account list in hand first, and send every company you might hire the same questions. Or the bank treats the manager as its customer and will not deal with the board: a letter to the bank and one to the manager, to go with the board's resolution. Or the company is not doing the job (unpaid vendors, accounting mistakes, double charges, ignored requests, extra fees): list each failure and ask for a written correction plan, credits and a named contact by a date. Or the company wants a fee on top of the monthly one, such as ten percent of an insurance claim: ask for the contract section, the work, an hourly or flat price and the license, plus a letter to the insurance agent about the claim. Or the board wants to stop an auto-renewing management contract or end it: a dated non-renewal notice that asks the company to confirm the last day of service. Or the contract is ending or the manager quit: a dated turnover list of funds, bank access, financial records, owner roster, contracts, keys and logins, with a final accounting. When a contract ends, a second letter tells every owner where to pay. Or the builder has left and still owes the owners' board the reserve accounting, the plans or an answer about its bond.",
  example: "I'm the president of Oak Hollow HOA. Our management company, Summit Property Management, has left two snow-plow invoices from January unpaid and charged us twice for the pool service in March, and nobody answers our emails. I'm Ana Reyes.",
  pickNote: "Only when the person is on the board (or is the board's officer) and the letter goes to the management company. An owner unhappy with the manager goes to the owner's management company tool; an owner whose manager ignores them goes to the tool that gets the manager to answer. A board that only wonders how to pick or switch companies has decided nothing yet: use considering, not nonrenew. A manager who asks for a percentage of a claim or another added charge: use fee. A bank that sends the board back to the manager: use bank, together with the tool that runs the board vote and makes the bank papers. Builder still picks the board: developer-turnover.",
  audience: "board",
  card: { group: "board", button: "Manage or switch the manager", text: "On the board and the management company is letting things slide, or you are thinking about a new one? Get the contract and records first, ask every company the same questions, and tell every owner where to pay." },
  lawSwept: true,
  steps: (a) => a.kind === "bank"
    ? [
        { title: "Vote first", text: "The bank needs proof of who decides. Hold a short board meeting and vote on who signs and who can only view. Get bank access back runs that meeting online and makes the resolution, the minutes and the secretary's certificate." },
        { title: "Send the bank all of it, addressed to the board", text: "Attach those papers and your bylaws. The letter asks whose name is on each account, who can move money, and for the forms. Ask for view-only access first: it is often the quickest yes." },
        { title: "Send the manager the second letter the same day", text: "One line from the manager to the bank is usually the fastest way. Keep the regular bills going through them until the new signers work." },
        { title: "Still sent back to the manager?", text: "Complain to the office that supervises the bank. helpwithmybank.gov shows which one it is, and takes the complaint itself for national banks (often N.A. in the name)." },
        { title: "Or move the money", text: "The board can vote to open accounts in the association's own name at another bank, with two directors to approve payments. Move the reserves first. Close the old account only after dues and automatic payments have moved, and tell every owner if the place to pay changes." },
      ]
    : a.kind === "considering"
    ? [
        { title: "Get your own file first", text: "The first letter asks for the contract, the bank accounts, the books and the list of logins. It does not say you may leave. The board should have these anyway, and a new company needs them to give you a real price." },
        { title: "Send every company the same questions", text: "Three is plenty. Call an association that left them, not only the ones they suggest. One good interview each is enough." },
        { title: "Vote before you give notice", text: "Sign the new contract first, or at least choose. Then come back here and pick the choice that ends the old contract." },
        { title: "Then the handover, and every owner", text: "Plan 60 to 90 days with both companies. The last letter goes to every owner with the date and the place to pay, because automatic payments do not move on their own." },
      ]
    : a.kind === "fee"
    ? [
        ...(a.claim === true ? [{ title: "Report the claim now", text: "Do not wait for the fee to be settled. Policies have deadlines. The second letter asks the insurance agent for the claim number, the adjuster and the dates." }] : []),
        { title: "Read the fee schedule", text: "Look in the management agreement for extra services, projects or insurance claims. If the fee is there, the vote is about whether to have the company do the work. If it is not, nothing is owed until the board agrees to it." },
        { title: "Compare like with like", text: a.claim === true ? "Filing a claim takes hours. Supervising a big repair can take months. Ask a construction manager or an engineer what they charge to supervise the same repair. If you want help arguing the amount with the insurer, ask a licensed public adjuster too." : "Ask one or two other companies what they charge for the same work." },
        { title: "Vote and write it down", text: `Decide in a meeting: what work, which price, and a maximum. Put it in the minutes and have the company sign it.${a.claim === true ? " Claim money goes to the association's account first, and the fee is paid from an invoice." : ""}` },
      ]
    : a.kind === "builder"
    ? [
        { title: "Ask the builder, not the manager", text: "What went into the reserves and what the bond covers are the builder's to answer. The letter asks for the accounting, the plans and warranties, and every guarantee still open." },
        { title: "Ask the office that holds the bond", text: "The second letter goes to the city or county. It asks what the bond covers, what is unfinished, and how to be told before it is released." },
        { title: "Sign nothing that says the work is done", text: "Walk the common areas with someone who knows construction first. If the money or the work is large, have a lawyer read the answer. Time limits for claims against a builder can be short." },
      ]
    : a.kind === "former"
    ? [
        { title: "Send it to each former director", text: "A dated list: bank and card access, logins, records and keys, with nothing to be deleted. It says what the board will do next if they do not hand over." },
        { title: "Go to the bank now", text: "Do not wait for the reply. Take the bank the minutes of the election or removal and ask it to change who can sign and to cancel the old cards." },
        { title: "Then the owners and the court", text: "If the date passes, tell the owners what is missing. A court can order records and property returned. The letter cites no law." },
      ]
    : a.kind === "nonrenew"
    ? [
        { title: "Send it the way the contract says, before the deadline", text: "Find the notice clause first: how many days before the end date, and whether it must go by certified mail or to a particular address. Send it that way too, and keep the proof." },
        { title: "Vote and record it", text: "Have the board approve ending the agreement in a meeting and record it in the minutes, so one director is not acting alone." },
        { title: "Line up what comes next", text: "Choose a new manager or plan self-management, and use the turnover letter as the end date nears." },
        { title: "Tell every owner", text: "Send the second letter to every owner, not only the ones who ask. Automatic payments to the old company do not move on their own." },
      ]
    : a.kind === "handover"
    ? [
        { title: "A dated turnover list", text: "Funds and bank access first, then ledgers, owner accounts, the roster, contracts, insurance, keys and every login held for the association." },
        { title: "A final accounting", text: "The letter asks for an accounting through the last day of service and for no payments without the board's written approval meanwhile." },
        { title: "The contract still governs", text: "It gives ten days or any earlier date the agreement sets. Read the agreement's termination section before sending." },
        { title: "Tell every owner where to pay", text: "The second letter goes to every owner, with the date and the new place to pay. Mail it to those without an email." },
      ]
    : a.alone === true
    ? [
        { title: "Ask as one director", text: "The letter says the board has not voted and gives no instruction for it. It asks for the papers behind the figures, sent to every director." },
        { title: "Take the answer to the board", text: "Put it on the agenda with the memo to your fellow directors, so that the board decides from the same papers." },
        { title: "Collect bids yourself", text: "You can ask other companies what they would charge without a vote. Only the board can sign. Bring two or three prices to the meeting." },
      ]
    : [
        { title: "List what has not been done", text: "Each failure with its date. Specifics are what a management company answers to." },
        { title: "Ask for a plan, not an apology", text: "A written correction plan with dates, the invoices and credits for wrong charges, the contract section for each service, and one named contact." },
        { title: "Put it on the agenda", text: "The letter says the board will review the reply and the agreement at its next meeting. It cites no law and accuses no one." },
      ],
  recipient: "Email of the management company, builder, former director or bank",
  fields: [
    { key: "kind", kind: "choice", label: "Which is it?", about: "bank if the bank will not deal with the board or sends it back to the management company about signers, access or statements; considering if the board is thinking about switching companies, asks how to pick one, or has not decided or voted yet; builder if the question is the builder's: reserves it did not fund, papers it did not hand over, its bond; nonrenew only if the board has decided to stop the management contract renewing or to end it; fee if the management company asks for a charge on top of its monthly fee, such as a percentage of an insurance claim or of a project; former if former directors or officers have not handed over accounts and records to the new board; handover if the management contract is ending, was terminated or the manager quit and things must be turned over; notice if the company is still the manager but is not doing the job", options: choicesOf(MANAGER_KINDS as Record<string, string>), required: true, ask: "Is the company still your manager, or is the contract ending?" },
    { key: "alone", kind: "check", label: "I am writing for myself; the board has not voted on this.", about: "true if the person is one director and the other directors disagree, defer to the manager or do not answer; the letter then does not speak for the board", when: (a) => a.kind === "notice" || a.kind === "considering" || a.kind === "fee" },
    { key: "claim", kind: "check", label: "The fee is for an insurance claim.", about: "true if the extra fee is for handling an insurance claim or is a share of the claim money", when: (a) => a.kind === "fee" },
    { key: "company", kind: "text", exact: true, label: "Who it goes to (the management company, the builder or the former director)", about: "the management company's name, for builder the builder's name, or for former the name of the former director or officer, if said" },
    { key: "bank", kind: "text", exact: true, label: "Name of the bank (optional)", about: "the name of the association's bank, if said", when: (a) => a.kind === "bank" },
    { key: "problems", kind: "text", long: true, label: "What has not been done, or what fee they asked for, with dates if you have them", about: "for fee, the fee the company asked for and how it told the board (On December 30 they emailed that they charge 10% of the total claim.); otherwise what the management company or the former director has failed to do, or for bank what the board asked the bank for and what the bank answered, in full sentences that name who and what (The September report has not been sent.)", when: (a) => !ending(a) && a.kind !== "considering" },
    { key: "endDate", kind: "text", label: "When the contract ends or renews, or when they left office (optional)", about: "the date the management agreement ends or ended, or the date the former directors left office, if said", when: (a) => ending(a) || a.kind === "former" },
    { key: "clause", kind: "text", long: true, exact: true, label: "The contract's notice or renewal clause (paste it, optional)", about: "the text of the management agreement's termination or renewal notice clause, if the person gives it", when: (a) => a.kind === "nonrenew" },
    { key: "successor", kind: "text", label: "Who receives everything (e.g. the new company, or the treasurer)", about: "who should receive the records and funds, such as the new management company, if said", when: ending },
    { key: "payFrom", kind: "text", label: "Where owners pay from now on, and from what date (optional)", about: "the new way and date for owners to pay dues, only if the person gave it, e.g. from March 1, pay Crest at crest.example/pay", when: ending },
    { key: "homes", kind: "text", label: "Number of homes (optional)", about: "how many homes or units the association has, digits only, if said", when: (a) => a.kind === "considering" },
    { ...STATE, required: false, ask: undefined, when: (a) => ending(a) || a.kind === "considering" || (a.kind === "fee" && a.claim === true) },
    { key: "condo", kind: "check", label: "Our community is a condominium.", about: "true if the community is a condominium", when: (a) => ending(a) || a.kind === "considering" },
    { key: "builderSigned", kind: "check", label: "The contract was signed while the builder ran the board.", about: "true if the management contract dates from before the owners elected the board, for example the builder's or developer's own management company is still there", when: (a) => ending(a) || a.kind === "considering" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board such as President or Treasurer, if said" },
  ],
  subject: (a) => (a.kind === "fee" ? (a.claim === true ? "The fee you asked for on our insurance claim" : "The extra fee you asked for") : a.kind === "bank" ? "From the board of directors: who may act on our accounts" : a.kind === "former" ? "From the board: hand over the association's accounts and records" : a.kind === "builder" ? "From the owners' board: reserves, records and your bond" : a.kind === "considering" ? (a.alone === true ? "From a director: the association's contract, accounts and records" : "From the board: the association's contract, accounts and records") : a.alone === true && a.kind === "notice" ? "A director's question: the papers behind these figures" : "From the board: our management agreement"),
  note: (a) => (a.kind === "bank" ? "Hold the board vote first. The letter says the board has voted, and it goes with the resolution, minutes and secretary's certificate." : ending(a) || a.kind === "considering" ? endNote(...([texts(a, "state").state, a.condo === true, a.builderSigned === true] as const)) : null),
  second: (a) => managerSecond(facts(a)),
  letter: (a) => boardManagerLetter(facts(a)),
};
