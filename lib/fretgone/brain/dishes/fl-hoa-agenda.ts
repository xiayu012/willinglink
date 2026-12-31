// 佛州 HOA 让董事会议某件事、会上发言：720.303(2)。
// law 是原文照抄（州参议院官网 2026 版，2026-12-31 读）；结论里每一句都要能在原文里指出来。改法了要重做。
import type { Dish } from "../dishes";

export const flHoaAgenda: Dish = {
  "id": "fl-hoa-agenda",
  "state": "FL",
  "matter": "Their homeowners association (not a condominium) has board meetings, and what they are asking about is getting an item onto the meeting agenda or speaking at a meeting.",
  "point": "Whether 20 percent of the voting interests will sign a petition, which forces the item onto the agenda.",
  "settled": "Under Florida Statutes 720.303(2), board meetings are open to all members, who may speak on all designated items, and notice posted at least 48 hours ahead must identify the agenda items. If 20 percent of the total voting interests petition the board to address an item, it must put it on the agenda of its next regular meeting or a special meeting held within 60 days after receiving the petition, give 14 days' notice, and let each member speak at least 3 minutes. The board is required to take the item up, not to approve it.",
  "todo": "Write the item in one sentence and count how many voting interests are 20 percent.",
  "forks": [
    {
      "id": "stage",
      "ask": "Do you have, or can you get, signatures from 20 percent of the voting interests?",
      "branches": [
        {
          "id": "petition",
          "when": "they can gather neighbors or want the board forced to take it up",
          "settled": "A petition signed by 20 percent forces the item onto the agenda within 60 days.",
          "todo": "Collect signatures with each address, and deliver the petition with proof of the date.",
          "letter": {
            "subject": "Petition to place an item on the board agenda",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: Petition from members\n\nUnder Florida Statutes 720.303(2)(d), the undersigned, holding at least 20 percent of the total voting interests, petition the board to address this item of business: [the item].\n\nPlease take it up at the next regular board meeting or a special meeting held within 60 days after receipt, with 14 days' notice to all members.\n\nSignatures, names and addresses:\n[signature lines]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        },
        {
          "id": "alone",
          "when": "they are acting alone or cannot get 20 percent",
          "settled": "Without a petition the board is not required by this section to add the item, but members may attend and speak on all designated items.",
          "todo": "Ask in writing for the item to be added, and attend; if it matters, gather 20 percent.",
          "letter": {
            "subject": "Request to add an item to the board agenda",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI ask the board to place this item on the agenda of its next meeting: [the item].\n\n[Why it matters and what you want decided]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        }
      ]
    }
  ],
  "letter": {
    "to": "Board of Directors and Community Manager",
    "subject": "Request to add an item to the board agenda",
    "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI ask the board to place this item on the agenda of its next meeting: [the item].\n\n[Why it matters and what you want decided]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
  },
  "law": "Florida Statutes 720.303 (2026), https://www.flsenate.gov/Laws/Statutes/2026/720.303\n(2) BOARD MEETINGS. — (a) Members of the board of administration may use e-mail as a means of communication but may not cast a vote on an association matter via e-mail. A meeting of the board of directors of an association occurs whenever a quorum of the board gathers to conduct association business. Meetings of the board must be open to all members, except for meetings between the board and its attorney with respect to proposed or pending litigation where the contents of the discussion would otherwise be governed by the attorney-client privilege. A meeting of the board must be held at a location that is accessible to a physically handicapped person if requested by a physically handicapped person who has a right to attend the meeting. The provisions of this subsection shall also apply to the meetings of any committee or other similar body when a final decision will be made regarding the expenditure of association funds and to meetings of any body vested with the power to approve or disapprove architectural decisions with respect to a specific parcel of residential property owned by a member of the community. (b) Members have the right to attend all meetings of the board. The right to attend such meetings includes the right to speak at such meetings with reference to all designated items. The association may adopt written reasonable rules expanding the right of members to speak and governing the frequency, duration, and other manner of member statements, which rules must be consistent with this paragraph and may include a sign-up sheet for members wishing to speak. Notwithstanding any other law, meetings between the board or a committee and the association’s attorney to discuss proposed or pending litigation or meetings of the board held for the purpose of discussing personnel matters are not required to be open to the members other than directors.\n1. Notices of all board meetings must specifically identify agenda items for the meetings and must be posted in a conspicuous place in the community at least 48 hours in advance of a meeting, except in an emergency.\n(d) If 20 percent of the total voting interests petition the board to address an item of business, the board shall at its next regular board meeting or at a special meeting of the board, but not later than 60 days after the receipt of the petition, take the petitioned item up on an agenda. The board shall give all members notice of the meeting at which the petitioned item shall be addressed in accordance with the 14-day notice requirement pursuant to subparagraph (c)2. Each member shall have the right to speak for at least 3 minutes on each matter placed on the agenda by petition, provided that the member signs the sign-up sheet, if one is provided, or submits a written request to speak prior to the meeting."
};
