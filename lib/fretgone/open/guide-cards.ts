// 内行卡（2026-12-19 jimmy：导购要懂功能、懂州、像人一样）：开发每个功能时定下的取舍，光读信看不出来。
// 只在推荐核对那一步、只给候选功能看。每条都来自该功能的代码注释和条文记录，没读过的不写。
export type Card = { use: string; avoid: string; cannot: string };

export const CARDS: Record<string, Card> = {
  "pet-rule": {
    use: "An old pet limit nobody enforced is suddenly enforced, or a new one catches pets that already live there: a formal request that they stay for the rest of their lives, for one home or for every pet already in the community (then the sender's own pet does not matter). Neighbors sign the same request with the button under the letter. In California, Nevada, and condominiums in Hawaii and Oregon it adds the state's rule for pets that came before a new or changed limit; in New York City buildings the city's three-month rule; in New Jersey senior housing the right of residents 62 or older. When dogs may not be walked on the sidewalks, paths or grass, it asks the board for one rule for everyone (leash, pick up, deal with the few who do not) and a pause until then; it cites the owners' right to use common areas in Colorado and Florida, and for condominiums in twelve more states and the U.S. Virgin Islands. Neighbors who are afraid to speak up can sign that too. Also asks for the exact rule and evidence in a complaint, removal or pet fee matter.",
    avoid: "Not for an assistance animal (approval tool). To raise the limit for good, also offer amendment. Do not use the letter to report neighbors who keep more pets.",
    cannot: "Outside New York City we found no statute that makes an association lose a pet limit because it was not enforced for years; courts decide that case by case, so the letter states the facts and asks the board to weigh them.",
  },
  "rules-vote": {
    use: "A rule or an amendment changed and the owner does not know how it was adopted, or doubts the vote. It asks for the text, date, meeting or ballot, notice, vote count, number needed and the recorded copy, and to hold enforcement until shown. Usually the first step for a disputed change.",
    avoid: "Do not use it just to get something repealed.",
    cannot: "Cites no law on who must vote (it differs by state and was not read). With the state given, it cites the law that a rule must be recorded or sent to owners first in Texas, South Carolina, Maryland, Georgia, Nevada and California. It does not undo the change.",
  },
  "reverse-rule": {
    use: "Owners want a vote to repeal a rule the BOARD adopted on its own. The statute text covers only California (Civ. Code §4365) and Virginia; elsewhere it only asks in general words.",
    avoid: "Do not use it for a change the owners themselves voted on, or for an amendment to the recorded declaration: that is changed by a new amendment, not by this.",
    cannot: "It cannot repeal or unwind a recorded amendment, and cannot say the vote was invalid.",
  },
  amendment: {
    use: "Owners want to change the governing documents, including undoing or softening an earlier recorded amendment (for example removing a deadline or a replace-everything requirement). Our AI emails the board the request with the state's steps and the share needed, and gives a petition owners print and sign. The page has ready-made terms to tick for a change that lets owners build something: what is already there may stay, shared property lines, cost, the gap between two fences, a survey.",
    avoid: "Not for finding out what happened; use rules-vote first.",
    cannot: "Needs many owners; the share required comes from the governing documents and state law. It does not challenge the old vote in court.",
  },
  "open-meetings": {
    use: "The board does not hold, announce or open meetings, or minutes are not shared or were never taken. When minutes were never taken it asks for confirmation of that and every other record: notice, attendance, ballots, recording, presentation.",
    avoid: "Do not offer it to fetch minutes the person was already told do not exist, except to get that in writing with the other records.",
    cannot: "Cannot create minutes or cancel a decision.",
  },
  "written-answer": {
    use: "The owner only gets verbal or conflicting answers about what a rule means, who is responsible or whether something is allowed.",
    avoid: "Last choice: skip it when another listed tool covers the subject.",
    cannot: "Cites no law and forces nothing by itself.",
  },
  records: {
    use: "They want to see money records, contracts, invoices, minutes, CC&Rs, ballots or other documents that exist. Also when they got only a summary, were refused without a reason, must come in person, or the board and the manager send them to each other.",
    avoid: "Not for documents they were told were never made.",
    cannot: "Gets copies only; time limits and certified-mail rules differ by state. In many states condominium owners use a different law than HOA owners: find out which it is, and tick condo when it is one. Virginia also wants the reason for the request.",
  },
  "virginia-records": {
    use: "A Virginia owner whose written records request was ignored or came back short. It picks the next letter from where they stand: the written request naming each record and their own purpose, a second letter with a date, or a written complaint under the association's own procedure asking for a dated decision with reasons, which is what the state office needs before it will look at anything. The page carries the state-office and circuit-court steps.",
    avoid: "Not a first request outside Virginia, and not a first request that only needs the right wording: that is records. Not for records they were told were never made.",
    cannot: "Only Virginia was built, so ask which state before offering it. The letters cite the Virginia sections we read and threaten nothing: whatever the owner says they will do next is only what they ticked themselves, and a blank means the letter states no consequence. It does not file with the Ombudsman or the court for them, and the page says plainly that attorney fees in court can be awarded against either side.",
  },
  "group-action": {
    use: "Several owners have the same problem: invite neighbors, share a lawyer, sign one letter. Good when they want to hear others first or split lawyer costs.",
    avoid: "Not when only this one home is affected.",
    cannot: "Gives no legal advice itself.",
  },
  repair: {
    use: "Something the association should fix is not being fixed: dated written request, asks for reports, insurance claim, other affected homes; follow-up if silent. Also when pests get in through the building (entry points sealed, connected homes checked), and when they were told there is no money (asks for the reserve balance and how and when the board will pay), or that it waits for a bigger project or bids (asks for the schedule and a small interim fix now). If they want to do the work themselves, it asks for written permission and who pays first; do not tell them to start without it. When someone came but it is still broken, it asks to reopen it and check the result together. When they say they cannot smell, hear or find a problem that comes and goes, it asks for the right specialist at the time it happens; suggest a dated log. When the HOA, the city, the builder or another association each say it is not theirs, it asks the HOA to bring them together at the site and settle in writing who is responsible. When the same work was already done elsewhere first, it asks how the order is decided. When a special assessment for the work was already paid, it asks what was collected, spent and left, and the dates. When they are selling or refinancing, it asks for a short signed statement to show the buyer or lender; remind them not to hide the problem from a buyer. When the HOA first said in writing it was theirs and then changed its mind, it quotes that message back and asks what changed; tell them to keep the message. If emails keep being ignored, the manager may never have told the board: suggest writing to the directors themselves if they can find the addresses, and going to the next board meeting: under two minutes, three points (what is happening, why it matters, what you ask for) and two printed photos; one owner got a contractor sent within a week that way. You can write those three points for them. When other homes have the same problem, fill that in: the letter then has a button for neighbors to sign the same request. When their own home was damaged because the shared part was left broken, the letter asks what the association knew beforehand and whether it will pay; they should report it to their own insurer now, without waiting for the board, and ask that insurer how it treats animal damage. If an animal nested or died inside, tell them to stay out of the droppings and let a wildlife cleanup company remove them: raccoon droppings can carry a dangerous parasite. A balcony or stair that may fall is also for report-hazard. For a condominium with water, fire or storm damage it also asks the association to report the damage under its master policy and send proof of insurance, quotes the state's law that the association repairs what it must insure where we have read one, and adds a claim notice to their own insurer.",
    avoid: "Not for getting back money already spent: owners usually are not repaid without written approval. Not for a neighbor's own property.",
    cannot: "Does not tell them to stop paying dues, and they should not.",
  },
  "who-handles": {
    use: "Two or more sides each say it is someone else's job: a tenant between the landlord or leasing company and the association, or a leak where the neighbor, the association and the insurers point at each other. One list, one link for each side; each line is taken with a date or refused with a reason, and all of them see it. Good when the person does not know who the owner is: the leasing company can add the owner. If fines are involved, ask what they remember their lease saying about association fines and put it in the background.",
    avoid: "Not when only one side is involved and silent (write to that side), and not as a reason to miss a deadline: a tenant or owner who has a fine notice with a hearing date still answers it.",
    cannot: "Does not decide who is responsible and cites no law. No one is forced to answer, but silence is shown to everyone. Nobody is contacted until the person sends it from their own page.",
  },
  "neighbor-rules": {
    use: "A neighbor breaks noise, smoke, hours, rental or trash rules, or rats or insects keep coming from an attached home whose owner will not treat it (asks the board to check the shared walls and treat the connected homes together). Also when someone puts powder, spikes or a sound device in a shared area, however often it is swapped for something new: the letter asks the board to remove it now, send one notice that covers every such item, and deal with what the owner is trying to stop; neighbors can sign the same request. Has a note to the neighbor, a letter to the board, and a report to a public office that can come out on its own.",
    avoid: "If they are afraid of the neighbor or already complained repeatedly, do not push the note to the neighbor: say they can skip it, write to the board (they can ask that their name be withheld) or report to the public office.",
    cannot: "Cannot make the board fine anyone.",
  },
  "board-welcome-letter": {
    use: "A board member or manager wants to welcome a new owner who is moving in: one friendly letter with the dues amount, how often and when they are due, how to pay, the main rules the sender lists, who handles routine matters and how to reach the board. The community details are the same each time; only the owner's name, unit and move-in date change.",
    avoid: "Not for a new owner asking the association for setup information (new-owner), and not for unpaid dues (board-dues-notice). Do not fill in dues, rules or contacts the sender did not give.",
    cannot: "It is not a resale disclosure or any notice state law may require, and cites no law. Blank items are left out; it does not summarize the governing documents.",
  },
  "board-snow-plan": {
    use: "A board member or manager wants all owners to know, before winter, how snow and ice are handled: the areas the association clears, who does the work, how deep the snow has to be, when to expect the plow, salt and ice, what each owner clears themselves, where to report a missed area and which season it covers. Good for the question owners ask every fall about who clears the walkways.",
    avoid: "Not for an owner whose snow was never cleared (repair), not a welcome letter (board-welcome-letter) and nothing about money (board-dues-notice). Do not tick the same area as both the association's and the owners' to clear, and do not invent a contractor, a depth or a time the sender did not give.",
    cannot: "Cites no law and does not say who is responsible for walks or ice under state rules or the governing documents (none were read, including Ohio). It promises nothing: where a depth or a time is given it adds that a long storm can push it back, and it does not say a missed area will be re-plowed.",
  },
  "board-violation-notice": {
    use: "A board member or manager wants to put one owner on written notice of a rule violation (trash, parking, landscaping, noise): the rule and the section it is written in, what was observed and on what date, a cure period, and where the state's recorded law requires notice and a hearing before any fine, the offer of that hearing. Neutral and fair to the owner; the manager is copied. The form under the letter runs the whole matter: nothing reaches the owner until a director approves it; the owner gets a private page to send a photo of the fix, ask for a hearing, disagree or ask for more time; neighbors get a link that opens the camera, and only the board sees who they are; for something a photo cannot show (smoke, a smell, noise, barking) neighbors instead get a page with one button to tap at the moment they notice it, which records the time and emails the directors to check the hallway at once, also before the notice goes out, and a check that finds nothing is recorded too; the hearing is online, with votes on the page (in Florida by a committee of non-directors); then the written decision, a daily account both sides see, a settlement offer, a final request, and small claims (California's SC-100 filled in; elsewhere who may appear for the association, and the facts to copy) or the full record for a lawyer. Offer it when an owner ignores calls, says the association has no authority (it answers with the recorded declaration), or runs a banned short-term rental (add screenshots of the listing).",
    avoid: "Not for an owner who received a notice (violation-response, fine-dispute) and not for unpaid dues (board-dues-notice). Do not invent a rule section, a date, a cure period or a fine amount the sender did not give; leave the adopted box unticked unless the sender said the board adopted the rule and notified owners.",
    cannot: "The letter decides no fine and gives no fine amount unless the board's adopted schedule has one. Our AI assistant says only what is visible in a photo, never whether a rule was broken. It does not write a lawsuit, and it never helps change gate codes, cut off services or post names. In a few places (such as Connecticut, Mississippi, Vermont, Wyoming and Puerto Rico) we could not confirm whether an association may use small claims without a lawyer, and the page says so. It cites only the state law we have recorded for notice and a hearing before a fine, in conditional wording; it does not say the rule is valid or the evidence is enough, and it does not replace the hearing, the committee or the board's written decision where required.",
  },
  "special-assessment-vote": {
    use: "A board member or manager needs money from all owners for a big job because reserves are short: roof, masonry, plumbing, road, pool. Answers the question boards get stuck on: how many votes it takes and whether the percentage counts all homes or only those who vote ('of the owners' or 'of the total votes' is all homes, so silence counts as no; 'of those present' or 'of the votes cast' is only those who vote). Ask for the wording of the clause, never for an upload. State rules are built in: in some places the board may act alone after notice (Illinois condominiums, where 20 percent of owners can petition for a vote within 21 days, and Florida with 14 days' notice), in some owners get a meeting where they can reject it (Connecticut, Delaware, Vermont, Washington, Pennsylvania), and in some they must approve (California above 5 percent of the budget, by secret ballot). The form under the letter runs it: every home gets its own share and page, votes or signed ballots are counted per home, homes that have not voted are reminded and listed, the payment letter goes out once more than half of the directors approve, then installments, reminders, past due notices, payment plans, the account and a closing letter on what was spent. When a share is too much to pay at once, offer the association loan: the association borrows, every home repays the same way each month, and the notice states the amount, rate, term, spending, monthly payment and total interest. It follows the state rules on borrowing (Washington, where owners can reject it after 14 to 50 days' notice; Connecticut, Hawaii, Maine, New York condominiums, Ohio, Indiana and Louisiana, where owners approve it). Ask for the lender's rate and years; if they have no quote yet, tell them to get one in writing first. When one owner is silent or will not pay, it also writes a separate letter to that owner: send your own contractor, say what you disagree with, or pay monthly, and what happens if there is no answer.",
    avoid: "Not for an owner who was charged (assessment-increase), one owner behind on dues (board-dues-notice) or an owner's own proposal (board-proposal). Do not guess the percentage or what it counts against. Do not call it an emergency unless they said so; tell them to get the danger in writing from an engineer first. Suggest the strongest honest steps to pass it: show each home its share, offer installments, put the photos and the bid in front of owners, and ask non-voters personally.",
    cannot: "It does not hold or collect money, and does not file liens. It does not find a lender, judge a lender's offer or sign the loan, and every home repays on the same terms: one home cannot pay at once while the others borrow. A click on the page counts as a vote only if the board confirms its documents or state law allow online votes; otherwise a signed paper ballot or a vote at the meeting counts and the board records it. In California the independent inspector of elections runs the ballot and the board enters totals. It does not say whether an Illinois declaration that asks for more than the statute still binds the board: a lawyer decides that. Where no state rule was found, only the governing documents decide, and the page says so. It could not read the law of American Samoa.",
  },
  "urgent-stop": {
    use: "The association is about to do something within days that cannot be put back: cutting trees, tearing out or demolishing, building over common land, destroying records. Prepares one packet: a page asking a lawyer the five things to settle today, the person's own statement of facts, the notice to the other side, a narrow list of what to pause until a hearing (with an exception when a professional says in writing something is dangerous), the evidence list and a statement form for neighbors. Offer it together with unauthorized-work, ongoing box ticked, sent the same day: the court will ask whether the board was asked, and a board that agrees in writing to pause ends the matter without a court. Under the packet they can open an evidence book (each photo saved with its time and sender, neighbors get their own link, printed as numbered exhibits), look up their own court's emergency procedure, and get reminders for the hearing.",
    avoid: "Finished work, money, fines, or a board that neglects a duty (injunctive-relief, repair, damage). Threats to a person: harassment-order or 911. Foreclosure, eviction and utility shutoff have their own urgent rules. Do not say they will win, that the board broke the law, or how large the deposit will be. Ask for the reason the board gives and put it in fairly: the judge will hear it anyway. Never add a date, a count or an expert opinion they did not give, because it is signed under oath.",
    cannot: "It does not write the complaint or the legal argument and does not file: a lawyer does. In Utah and New Jersey, whose courts publish a form for this, the packet ends with the answers in the form's own order to copy across; it does not fill the form itself. Say before they decide that in most places the judge can make them put up money before the order takes effect (15 places let a judge waive it, in 7 it is up to the judge, in the others we found no waiver in the rule), that they can lose that money if the order turns out wrong, and that in some states or declarations the loser pays the other side's lawyer. An order given before the other side is heard is short, often 10 to 14 days. California, Florida, Nevada, Oregon, Indiana and Wisconsin condominiums have an exception to mediation first for urgent orders; for other states say to check the declaration. The rules were read mostly on reprint sites, so the lawyer should check the current text.",
  },
  "harassment-order": {
    use: "Someone in the community (neighbor, director, owner, tenant) threatens, follows, films, pounds on the door of or keeps harassing a person. Names the state's civil order open to people who are not family or partners, and writes the dated statement of facts for the court's form. Works for a director harassed by an owner too.",
    avoid: "Immediate danger: 911 first. Not for fines, rude emails about HOA business, criticism, or ordinary noise. Do not add incidents, dates, words or fear the person did not state: it is signed under oath. Never tell them the facts are enough.",
    cannot: "It is not filed for them and does not decide whether the facts meet the state's test. Under the statement, in every state, they type their county and our AI reads that court's own pages and gives one printable list: where to go first (in some places the district attorney), which window, hours, what to bring, online or in person, and what to ask the clerk when no page says it. In some states we could not confirm an order for neighbors; then it says so and sends them to the clerk. In 23 more places, Tennessee included, it fills in the court's own form on the person's device, leaving sworn boxes, dates, addresses and the signature to them. Elsewhere it links the court's form, where there is one, and says which answer goes in which box. Under the statement they can open an evidence book: photos of notes with where and when, neighbors' own written statements, printed as numbered exhibits. In California it fills in the court's own forms (CH-100, CLETS-001, CH-109, CH-110, CH-200, extra pages when needed) on the person's device; ask for what those forms need (the last time and its date, earlier times, county, weapon, injury, police, whether they want protection right away) and leave out anything not said. It then opens their county court's filing page with the upload order; they sign in, sign and submit themselves. From January 1, 2027 California courts must accept these requests online and must let the parties appear at the hearing remotely without a fee (Code of Civil Procedure section 527.6(y)(1) and (i)(2)). Once the court gives a hearing date they enter it under the forms and email it to us; we then remind them of service, what to do if service failed, what to bring, the result and renewal. It does not remove a director or make the board act.",
  },
  "no-board-meeting": {
    use: "Every director resigned or left and nobody can call a meeting or receive a petition (Arizona, Delaware, Kansas, Michigan, Oklahoma, Pennsylvania). Writes the notice, called by one member under the state's law, for a special meeting to elect a new board. Fits a board that resigned as a group to dodge a recall: then also answer the fear behind it, that the same people come back. If some of them take seats on a set date, tell the owner to hold the meeting before that date, and in Arizona that a board which does not hold a recall meeting within 30 days of a valid petition is deemed removed and removed directors cannot serve again until that term ends (A.R.S. §33-1813(A)(4) and (7)), with whether it reaches people who resigned first left to a lawyer.",
    avoid: "One director still in office: board-seats or receiver-notice. A sitting board owners want out: petition. Do not state why the directors left unless the person knows it as a fact.",
    cannot: "It does not set the quorum or proxy rules (bylaws), does not count votes and does not decide whether a director who resigned before a recall may come back; Arizona's text on removed directors is quoted and that question is left to a lawyer.",
  },
  "entry-request": {
    use: "A director or manager who cannot get into an owner's home, or get the key, for a leak, pests or a required repair or inspection, because the owner refuses or does not answer.",
    avoid: "An owner whose association wants to enter: entry-notice. Something happening this minute: emergency services and the documents' emergency entry clause first.",
    cannot: "Does not itself give a right to enter; that comes from the governing documents and state law, which the board should check.",
  },
  "director-record": {
    use: "When a meeting cannot happen, do not just ask for a date: say what a court can do in their state and that every owner pays. If owners do not show up or volunteer, send it to all owners (sendTo owners). When owners do not show up, draft that at once: every court sentence in the letter is conditional (if the meeting or election is not held, if the board has no quorum), so it is accurate without first asking which meeting it is or how many directors are seated; name and HOA name may stay blank. Also a director or officer whose fellow directors act without a vote, leave them out, withhold records, or will not hold a board meeting. Also a president whose board never meets and who needs a meeting on the calendar, for example so an owner can answer a violation.",
    avoid: "Owners use hold-meeting, petition or board-conduct instead.",
    cannot: "Does not itself call the meeting or make a decision valid; who may call one, the notice and whether email votes count depend on the bylaws and the state. When a director asks for documents or the same access and gives the state, the letter adds the state statute that gives a director the right to inspect records, if one was found (18 states, written conditionally for an association that is a nonprofit corporation); for other states it says nothing about that right and never says a director has no right.",
  },
  "owner-request": {
    use: "The manager or management office is not answering calls or emails about one thing they asked for.",
    avoid: "Not when the thing itself has its own letter (a repair, a change, records, a fine, a bill): that letter asks for it with the right questions and is followed up too.",
    cannot: "Our assistant calls only the office phone the person gives, after two business days without a reply; it cannot make them agree.",
  },
  "ev-charger": {
    use: "They want to install an electric car charger at home, in their parking space or in a shared area.",
    avoid: "Other changes to the home use change-request.",
    cannot: "Only some states have a charger law we have read; elsewhere it is a clear request that accepts the usual conditions. Do not call it approved because time passed.",
  },
  "contractor": {
    use: "A crew working in the community starts too early, works on their lot without notice, or blocks their driveway. Writing to the crew is the fastest; the association gets a copy.",
    avoid: "Not for damage the crew caused (unauthorized-work or damage) or for the quality of an association repair (repair).",
    cannot: "Working hours depend on the city and the association's contract; we have not read every city's rules.",
  },
  "crew-damage": {
    use: "A crew working for the association broke something by accident: a rock from a trimmer, a plow, a ladder, paint overspray. First photos, then a safe temporary cover: they do not have to leave it dangerous to prove it. The association hired the crew, so it holds the work order and the insurance certificate; the contractor holds whatever inspection it claims. Ask when it happened compared with the work, where the pieces fell (inside or outside), what they kept, and exactly who said the association would fix it: those words go in the letter. Two letters: the board, and the contractor.",
    avoid: "Not when they want the work itself stopped or nobody was allowed to come in (unauthorized-work), not a contractor's bill (contractor-bill), not a leak or worn-out part (repair). Do not say the association or the contractor is legally responsible: a rock found beside the glass makes it likely, not proven, and the documents may make this part the owner's to maintain. Who maintains it and who pays for breaking it are two questions.",
    cannot: "Does not decide fault and cites no law. If both refuse, the way to get paid is small claims court or the contractor's insurer. Ask their own insurer about the deductible and premium before making a claim there.",
  },
  "contractor-bill": {
    use: "A contractor bills the owner for work the association ordered, or that was done to find or stop a shared problem (a leak from a roof, balcony or pipe). What decides it is who ordered the work, not whose drywall it is: the contractor should be paid, by whoever hired them. Two letters: the board confirms who ordered it and pays or quotes the rule, and the contractor shows the work order, bills the right party and holds the bill. When the crew opened something inside the home, 27 states and D.C. have a rule on who repairs it, and the letter adds it. If neighbors had the same problem, say so in the letter and suggest they ask together.",
    avoid: "Not a charge the association put on their own account (account-dispute), not poor work by an association crew (repair), not a crew they want stopped (unauthorized-work). Do not tell them the bill is void or to ignore it. If they asked for the work themselves, say plainly that they may owe the contractor and that the letter asks the association to pay or repay it.",
    cannot: "Many documents make the inside of a home the owner's cost, so the answer can depend on what theirs say. It does not stop a lien or a court deadline, and we have not read each state's contractor lien rules: if a lien notice or court papers arrive, they should act right away.",
  },
  "insurance-request": {
    use: "They need to see or understand the association's insurance: cost, deductible, what is covered inside a unit, a lapse. Also when a mortgage company wants proof of it or threatens to buy coverage and bill them, and when their own insurer needs the association's papers for a loss assessment claim.",
    avoid: "Not for a leak or damage itself (repair, damage).",
    cannot: "Does not make an insurer pay. Never suggest asking the board to change how it describes the cause or date of a loss; it has to match the records.",
  },
  "resale-docs": {
    use: "Two jobs. They are selling and the association will not send the documents or payoff statement. Or a loan was refused because of the building: low reserves, delinquencies, insurance, a lawsuit, open repairs, or an ineligible list nobody explains.",
    avoid: "Not for a buyer deciding whether to buy (before-you-buy).",
    cannot: "Does not get the building off a lender's list; the association has to fix the cause and answer the lender. Whether the board had to tell owners depends on the state, so do not say it did.",
  },
  petition: {
    use: "Owners acting together. Remove directors, make the board call a meeting, send a joint letter, or win a board election. Pick the election choice when the same people always stay on the board, a meeting failed because too few owners came, or the owner wants to run: neighbors say on one page whether they will come, sign a proxy or mail a ballot, we count homes against the number needed, chase the ones who only promised, give each candidate a sign-up form, and carry on when the date moves. For a removal the page lists the election of replacements as its own item: bylaws often let the remaining directors fill empty seats, so removing only some of the board without that item can hand them the choice. A special meeting usually decides only what its notice names, so undoing a rule goes on the list as a separate item too.",
    avoid: "To complain about how an election was run, use board-election; the two go together after a failed or rushed election. Seats not put to a vote for years: hold-election.",
    cannot: "A yes by email is not a proxy: only a signed form counts. Proxies cannot elect directors in Arizona, California, Nevada, Florida condos or Illinois common interest communities, so there it chases ballots; in Minnesota, North Dakota and Ohio they need the bylaws' permission. The bylaws' own turnout number usually wins over the state default. Does not decide whether a board counted correctly.",
  },
  "board-election": {
    use: "A board election with little notice, no way to run, doubtful ballots or no records. Also a recall vote that is already scheduled when the manager or board will not say who runs it, how ballots are handled, or what happens if too few owners come. Also when open violations, fines or a balance are used to keep someone from running or voting: one letter before the meeting gets their standing settled in writing, with the law of 14 states that limits this (some void such a rule, some require a hearing first or end it once the item is fixed). Also when ballots were thrown out or a result was set aside: one letter to the board and the inspector to keep the ballots, give the count and show the rule, which neighbors can sign too.",
    avoid: "To ask for a recall meeting in the first place, use petition. No election for years: hold-election. The election failed for lack of owners, or they want to run and win the next one: petition (win a board election).",
    cannot: "Does not overturn a result or make a vote run by owners valid; the bylaws and the state decide that.",
  },
  "fine-dispute": {
    use: "A fine or violation notice they dispute, in a state with a hearing law. The letter carries their side: it was not them, the association approved it, it was there when they bought, already fixed. It also covers a hearing held without them because the notice came late, and a hearing that ended in a fine or no answer. In Texas, Florida, Idaho, Minnesota and Colorado it also states when the association may charge its attorney's fees to the owner.",
    avoid: "Not for ordinary bills or dues (account-dispute).",
    cannot: "Does not cancel the fine; deadlines and hearing rights differ by state.",
  },
  "hold-meeting": {
    use: "Offer it whenever they say no annual or board meetings have been held, the board has dwindled to one or two people, or the manager runs everything without meetings: several states let a member ask a court to order a meeting.",
    avoid: "Owners who never attend or volunteer: director-record with sendTo owners, drafted at once. A director whose fellow directors will not meet: director-record. Not when meetings are held and only minutes are missing.",
    cannot: "Only for states whose statute text is in the tool; no help undoing a decision already made.",
  },
  "records-reply": {
    use: "An owner asked your board for records. We write the answer your state's law calls for: what they can see, when, what copies cost and what you may hold back. We also write the list for your manager and remind you before the deadline.",
    avoid: "Only for a board member or manager who received a records request. An owner who wants records uses the records request.",
    cannot: "It does not decide what a court would order, and it does not send anything itself.",
  },
  "good-standing": {
    use: "The state's business record says the association is dissolved, revoked, suspended, not registered or not in good standing, often for years. Both sides use it: a director who wants to fix it (side board; told when an owner raised it, which adds an answer to that owner), and an owner who found it (side owner). Read its note for their state before you say what happens to the years in between: in most states a reinstatement counts from the day of the dissolution, so never say it only fixes things going forward.",
    avoid: "Not for whether the HOA has power over a home at all (authority-request) or for a records request (records-reply on the board, records for an owner); those can go next to it.",
    cannot: "Does not file anything with the state. A lapsed record alone does not void dues or fines, so never tell an owner to stop paying. In Alaska a dissolved nonprofit corporation has to form again; in North Dakota the time in between stays open.",
  },
  "public-records": {
    use: "Write to a fire marshal, building department, city or county for its orders, inspection reports and fees. We track the legal deadline and write the next letter if they do not answer.",
    avoid: "Only when a government office has the records. For the association's own records, use the records request.",
    cannot: "Asking for records does not pause the deadline to appeal an order.",
  },
  "contest-lien": {
    use: "The association already recorded a lien on the home and the owner says it is wrong: a payment that cleared, a small fee nobody showed them, charges they never got notice of. Prepares the notice the statute gives owners. Florida (houses and condominiums): the owner records it, the clerk mails it to the association, and the lien is void if no suit is filed in 90 days. Indiana: the owner sends it by certified mail; one year for a homeowners association, 30 days for a condominium. Under the notice they give us the served date by email; we remind them before and after the deadline and then send the next paper: in Florida a letter asking for a recorded release, in Indiana the affidavit that releases the lien when recorded.",
    avoid: "Not before a lien is recorded, and not once there is a lawsuit (account-dispute, and a lawyer). Say before they decide that it can bring a lawsuit, that it does not erase the debt, and that in Florida an association that wins recovers its reasonable attorney's fees. If only a small amount they accept is left, tell them paying it in full and getting a release is cheaper than a court case. Do not tell them the lien is invalid or that the association will not sue. The choice is theirs.",
    cannot: "Only Florida and Indiana: we looked in all 56 US jurisdictions and found no such owner notice for association liens elsewhere, though the law of American Samoa and the U.S. Virgin Islands could not be read. In Ohio and New Jersey the owner can instead ask a court to discharge the lien; we do not prepare that. We do not record, mail or file anything, and do not check the court records for them. The Indiana condominium deadline comes from reading two laws together and we found no court decision on it, so they should ask a lawyer first.",
  },
  "account-dispute": {
    use: "Wrong or disputed charges, a payment the HOA says it never got (often after a new manager or a stopped autopay), old dues they were never billed for, the previous owner's debt, late fees, a repair charged to them, a payment plan, collection or court papers over dues. With a collector or law firm involved it can write two letters: one to the board, one that asks the collector to prove the debt. When late fees or interest are part of it and we have read a limit or a condition for the state and the kind of home, the letter quotes it and asks for anything above it to be taken off or refunded. Many of these limits are only for condominiums. Where we found no such law, the letter cites none.",
    avoid: "Not for a violation fine (fine-dispute) or for a general dues increase (assessment-increase).",
    cannot: "Does not stop collection or erase the balance; they should not just stop paying. When the owner has court papers and gives the state, the letter adds what that state requires before an association may foreclose (a minimum amount or months overdue, a board vote, or no foreclosure for fines alone) for the states where that was found: Arizona, California, Connecticut, Delaware, Georgia, Maryland, North Carolina, Vermont, Washington. Other states get no such line, and that does not mean there are no conditions.",
  },
  "before-you-buy": {
    use: "They have not closed yet and a rule may not fit their life: more pets than allowed, a work vehicle, renting it out, a planned change, an entry clause. An agent saying nobody enforces it is not the association's answer. The best time to ask is before the offer; if already under contract, before the last day they can cancel.",
    avoid: "Not for someone who already owns the home (exception-request, pet-rule, change-request), a new owner with no contact (new-owner), or a seller or lender who needs documents (resale-docs).",
    cannot: "The association may not answer a buyer, and it may say no. We have not checked, state by state, what a buyer may demand, so do not say it must answer or hand over documents. Does not write the purchase contract; the agent or a lawyer adds a condition to it.",
  },
  "developer-turnover": {
    use: "The developer still picks the board. Many states let owners elect some directors once a share of the homes is sold, and end the developer's control later. Ask roughly how many homes are sold and how many are planned in all; no papers needed. The letter works out whether that point has passed, quotes the state's law, asks for the election by a date, and neighbors can sign the same request and gather votes for their candidates.",
    avoid: "Not for a board that owners already elect: use petition to win an election or hold-election when elections stopped.",
    cannot: "Before that point the law gives owners no seat yet; the letter says how many homes are left and asks for the plan. Some states have no such rule for houses, only for condominiums. One third of three directors is one seat, so the developer may still outvote owners on dues. Do not call the developer dishonest: often nobody scheduled the election.",
  },
  "bought-before-assessment": {
    use: "They bought recently and the association now wants a special assessment, a loan payoff or money for a project that began before they owned the home. First ask what the resale papers from the purchase say and when the charge was approved; if they do not know, the letter asks the association for both. Once they know, it writes to the association, quoting the state's law where we have read one, or a neutral letter to the seller through the title company.",
    avoid: "Not for the previous owner's unpaid dues or an old balance (account-dispute), or for an owner who only doubts the amount or how it was adopted (assessment-increase).",
    cannot: "Does not promise that the seller or the association will pay. If the papers listed it, or it all started after closing, it most likely falls to the buyer; say so. The laws we quote do not cover a charge approved after closing, and in many states they are only for condominiums. The purchase contract may decide it and we have not read it.",
  },
  "assessment-increase": {
    use: "Dues jumped or a special assessment appeared: asks for the budget, notice, minutes, the authority and how it was calculated. California and a few states have rules on big increases or owners rejecting a budget. Also when each home's share is calculated differently from the documents (bedrooms instead of square footage, small units paying the same); they should keep paying meanwhile.",
    avoid: "Not for a single wrong charge on their own account (account-dispute).",
    cannot: "Does not cancel the increase.",
  },
  "management-company": {
    use: "The management company performs badly or overcharges and owners want the board to see the contract, fees and bank statements and put the manager on the agenda. Neighbors can sign a joint request (end date and notice day, an open recorded vote, two other bids) with the button under the letter; signers put their name to the request only, with no accusations and no comments.",
    avoid: "Not for one unanswered email (owner-request).",
    cannot: "Owners cannot fire the manager; only the board can.",
  },
  "old-restrictions": {
    use: "There is no homeowners association, but an old recorded declaration (deed restrictions, covenants, CC&Rs) still covers the lots: it wants approval from an architectural committee nobody can find, or bans something they want. A letter shows the plan to the closest neighbors and asks who serves on the committee, what worries them, and for a signed line that they do not object. A second letter asks all owners whether enough of them would sign to remove only the named parts. Tell them to read the paper first for three things: what happens if the committee does not answer (often the request counts as approved after a set number of days), who appoints its members, and when and by how many owners it can be changed.",
    avoid: "A group or company claims power or asks for money: authority-request. A working association: change-request for a project, amendment for the rules.",
    cannot: "Neighbors who sign are not the committee, and another owner may still object or sue. It does not say the paper has expired: states differ on old restrictions and we have not checked each one. It writes the invitation, not the document that gets recorded; a lawyer or title company does that.",
  },
  "angry-owner": {
    use: "An owner is furious with the board or one director: shouting, turning up at the house, long angry emails to everyone, a lookalike address on proxy forms. One calm letter from the whole board answers the facts once, sets one written channel and says the owner's rights do not change. With a lookalike address there is also a neutral notice to all owners. It also covers a resident who goes after neighbors or guests, often over a public or shared parking spot they call theirs: a letter to that home says whose place it is, what was reported and what must stop, asks for any paper that proves the claim, and a second notice that names no one tells every home what to do.",
    avoid: "Threats, stalking or coming back after being told not to: harassment-order, and 911 in danger. Not for an owner writing about a hostile director (board-conduct).",
    cannot: "It cannot stop the owner from criticizing the board, writing an article, campaigning or collecting proxies, and it does not try to. It decides no fine and threatens nothing. It gives the board no power over a public street and does not file a court request for a neighbor. The board still has to answer records requests and repair reports.",
  },
  "board-conduct": {
    use: "One director or officer is hostile to them, retaliates, acts alone without the board or misuses their information. Also a threat to sue (defamation, cease and desist) or a fine for complaining, posting or reviewing: pick kind threat. Written to the whole board.",
    avoid: "Not to remove directors (petition) and not for a threatening neighbor (that is for police).",
    cannot: "Accuses no one of a crime. Cites anti-retaliation law only for CA, NV, HI, MD, MN (from 2027) and Florida condos; elsewhere none was found. It is not a defense to a lawsuit already filed: that needs a lawyer before the answer date.",
  },
  "equal-enforcement": {
    use: "They are cited for something neighbors also do with no consequence.",
    avoid: "Only when they actually said others do the same.",
    cannot: "Does not say the enforcement is unlawful (states differ and were not read).",
  },
  "board-proposal": {
    use: "They want the board to adopt, change, drop or decide something: a written proposal for the next agenda, a recorded vote and a written answer. Also when the board has sent out a draft rule and has not voted: it asks for changes, for the provision that lets the board make the rule itself, and for the revised text before the vote. Also a director who wants owners to hear about big work before the bill: kind inform, with work, why and assessment filled from what they said; it writes the letter to the directors and the message to all owners. Also when neighbors offer to clean up or improve a shared area themselves: it lets the board set the conditions (plan, insurance, buried lines, upkeep). For a neighborhood petition to the board, the button under the letter gives a signing link, one signature per home and no comments.",
    avoid: "Not for changing the recorded documents (amendment). For one repair at their own home, use repair.",
    cannot: "Does not make the board adopt anything; they should not start on common property before written approval.",
  },
  "vehicle-rule": {
    use: "The association objects to a work truck, company car, pickup, police or fire vehicle, RV, boat, trailer or a car that does not run at their own home. Ask the state and what the vehicle is: in Florida HOAs, Utah and (from January 1, 2027) Minnesota an ordinary work vehicle in the driveway is protected, and several states protect police, fire, ambulance or utility vehicles; the letter then cites the law and asks the board to withdraw, for neighbors with the same notice too.",
    avoid: "Not for a ban on a public street, a tow, or an assigned space. If a fine is already charged, use fine-dispute; it cites the same law.",
    cannot: "Does not decide whether their vehicle is over the weight limit; in states without such a law it only asks for the rule and how it is applied.",
  },
  "street-parking": {
    use: "A notice, fine or tow threat for parking on a street that may be public, in any state. Arizona, Nevada, Colorado, Utah and Florida have a law limiting the association there, and Minnesota from January 1, 2027; the letter cites it and asks for the record only the association has. Neighbors on the street can sign the same request with the button under the letter. If a fine is already charged, fine-dispute carries the same law and also asks for the hearing.",
    avoid: "Not for private streets the association owns, or assigned spaces (parking-space).",
    cannot: "Does not decide whether the street is public; the city or county can say. City and county parking rules still apply. In Nevada and Florida the law does not protect trailers, boats or RVs. Elsewhere it cites no law.",
  },
  "violation-response": {
    use: "A violation letter or warning in any state: ask for the exact rule, the evidence, what to fix and by when, and give their side. Also when the notice has the wrong person or home (the letter asks how it was connected to them and to keep the video; do not name a neighbor as the one who did it). Also when they are cited for something the association should maintain or its contractor broke, that was already there when they bought the home, or that the association approved earlier. In Texas and Utah a notice about the owner's own security or doorbell camera gets the state's camera law.",
    avoid: "If a fine is already charged and their state has a hearing law, fine-dispute fits better.",
    cannot: "Does not claim they did not violate anything.",
  },
  "tow-notice": {
    use: "Their car was towed or they were charged to get it back, or towing is threatened: papers they can file without the towing company (police or city attorney report, card dispute, tow hearing or small claims statement) or a letter to the HOA.",
    avoid: "Not for parking disputes without towing.",
    cannot: "Cannot promise the money comes back.",
  },
  "change-request": {
    use: "They want approval for a change to their home, or were denied or ignored: fence, exterior, AC, solar, vent, internet line, screens, assistance animal. Disability requests get the fair housing wording, including a rule or a service that must adjust (bins, a parking space, more time after surgery): pick service, and give any fee they want for it and whether they are fining. When something is broken and approval is slow (AC, window, leaking roof), it asks for a quick decision, one full list of missing papers, and temporary protection meanwhile. Do not tell them to start without approval. After a denial, ask what reason was given and what they would say to it or change; a letter that answers the reason does better than one that repeats the request. A board that demands medical records or a diagnosis for a disability request: tick records; the letter offers reliable confirmation and states what the federal guidance says they may ask. If they read the documents and found no rule against it, the letter asks the board to name the section; many documents still require approval for any exterior change, so do not call it allowed. If their documents give a time limit for deciding, the letter quotes it and asks which date the board counts from; whether silence means approval depends on what those documents say. If the work was already done without approval (often by a contractor who was meant to ask), the letter says so plainly and asks the board to review it now and say what would need to change. It can also ask for the written standards when nobody will say what is allowed, and ask why theirs differs when other homes already have the same thing. A security or doorbell camera in Texas or Utah gets the state's camera law.",
    avoid: "Not for changing a rule for everyone (amendment).",
    cannot: "Does not approve anything; state limits on denials exist only where the law was read.",
  },
  "neighbor-leak": {
    use: "Water from the home above or next door. One page, two letters. To the neighbor: what was found, repair by a date or written permission for the owner's plumber, their insurer and claim number. To the board: whether it will use its right to enter, and whether damaged joists or a shared wall are common area it must repair. If the neighbor already went silent, both go out now.",
    avoid: "Not for outdoor water (drainage) or a leak from the association's own pipes or roof (repair).",
    cannot: "Does not decide who pays, and nobody may work on the neighbor's pipes without the owner's permission. The entry law is named only where it was read; in California entry depends on the declaration.",
  },
  drainage: {
    use: "Water outdoors from common area or a neighboring lot onto their yard or home. When the city, the builder and the HOA each say it is not theirs, it asks the HOA to bring them together at the site.",
    avoid: "Not for leaks inside a building (neighbor-leak or repair).",
    cannot: "Cites no law and does not decide who pays.",
  },
  "access-cutoff": {
    use: "Gate, fob, garage, mailbox or amenities switched off over their account or a dispute: ask to restore what is needed to get into their home and for the rule, notice, hearing and itemized balance. Also for someone who never got a key, fob, gate code or parking permit, is still waiting for one, or is asked to pay for it.",
    avoid: "Not for an entrance closed for construction.",
    cannot: "Does not say the cutoff or the fee is illegal. Without a permit a car can still be towed until they confirm in writing.",
  },
};
