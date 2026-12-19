// 内行卡（2026-12-19 jimmy：导购要懂功能、懂州、像人一样）：开发每个功能时定下的取舍，光读信看不出来。
// 只在推荐核对那一步、只给候选功能看。每条都来自该功能的代码注释和条文记录，没读过的不写。
export type Card = { use: string; avoid: string; cannot: string };

export const CARDS: Record<string, Card> = {
  "rules-vote": {
    use: "A rule or an amendment changed and the owner does not know how it was adopted, or doubts the vote. It asks for the text, date, meeting or ballot, notice, vote count, number needed and the recorded copy, and to hold enforcement until shown. Usually the first step for a disputed change.",
    avoid: "Do not use it just to get something repealed.",
    cannot: "Cites no law (who must vote differs by state and was not read). It does not undo the change.",
  },
  "reverse-rule": {
    use: "Owners want a vote to repeal a rule the BOARD adopted on its own. The statute text covers only California (Civ. Code §4365) and Virginia; elsewhere it only asks in general words.",
    avoid: "Do not use it for a change the owners themselves voted on, or for an amendment to the recorded declaration: that is changed by a new amendment, not by this.",
    cannot: "It cannot repeal or unwind a recorded amendment, and cannot say the vote was invalid.",
  },
  amendment: {
    use: "Owners want to change the governing documents, including undoing or softening an earlier recorded amendment (for example removing a deadline or a replace-everything requirement). Neighbors sign by email toward the needed share.",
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
    use: "They want to see money records, contracts, invoices, ballots or other documents that exist.",
    avoid: "Not for documents they were told were never made.",
    cannot: "Gets copies only; time limits and certified-mail rules differ by state.",
  },
  "group-action": {
    use: "Several owners have the same problem: invite neighbors, share a lawyer, sign one letter. Good when they want to hear others first or split lawyer costs.",
    avoid: "Not when only this one home is affected.",
    cannot: "Gives no legal advice itself.",
  },
  repair: {
    use: "Something the association should fix is not being fixed: dated written request, asks for reports, insurance claim, other affected homes; follow-up if silent.",
    avoid: "Not for getting back money already spent: owners usually are not repaid without written approval. Not for a neighbor's own property.",
    cannot: "Does not tell them to stop paying dues, and they should not.",
  },
  "neighbor-rules": {
    use: "A neighbor breaks noise, smoke, hours, rental or trash rules. Has a note to the neighbor, a letter to the board, and a report to a public office that can come out on its own.",
    avoid: "If they are afraid of the neighbor or already complained repeatedly, do not push the note to the neighbor: say they can skip it, write to the board (they can ask that their name be withheld) or report to the public office.",
    cannot: "Cannot make the board fine anyone.",
  },
  "fine-dispute": {
    use: "A fine or violation notice they dispute.",
    avoid: "Not for ordinary bills or dues (account-dispute).",
    cannot: "Does not cancel the fine; deadlines and hearing rights differ by state.",
  },
  "hold-meeting": {
    use: "Offer it whenever they say no annual or board meetings have been held, the board has dwindled to one or two people, or the manager runs everything without meetings: several states let a member ask a court to order a meeting.",
    avoid: "Not when meetings are held and only minutes are missing.",
    cannot: "Only for states whose statute text is in the tool; no help undoing a decision already made.",
  },
};
