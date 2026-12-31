// 佛州 HOA 查阅记录：720.303(5)。
// law 是原文照抄（州参议院官网 2026 版，2026-12-31 读）；结论里每一句都要能在原文里指出来。改法了要重做。
import type { Dish } from "../dishes";

export const flHoaRecords: Dish = {
  "id": "fl-hoa-records",
  "state": "FL",
  "matter": "Their homeowners association (not a condominium) is being asked by them for records or documents, or they want to see some, and getting to see them is the thing they are asking about.",
  "point": "Whether a written request reached the board and ten business days have passed.",
  "settled": "Under Florida Statutes 720.303(5), official records must be available to a parcel owner within 10 business days after the board or its designee receives a written request. The owner may photograph or scan them with their own device at no fee. The association may not require a proper purpose or any reason. Some records are excluded, such as attorney-privileged material, personnel and medical records and other people's personal identifiers.",
  "todo": "Name the records and the period, and send the request by certified mail, return receipt requested.",
  "forks": [
    {
      "id": "stage",
      "ask": "Have you made a written request, and how long ago did they receive it?",
      "branches": [
        {
          "id": "not_asked",
          "when": "they have not made a written request yet, or only asked out loud",
          "settled": "The 10 business day clock starts only on a written request; sent by certified mail, return receipt requested, a failure to comply is presumed willful.",
          "todo": "Send the written request now.",
          "letter": {
            "subject": "Written request to inspect official records",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: Records request, [your address]\n\nUnder Florida Statutes 720.303(5), I request access to inspect and copy these official records: [which records and for what period].\n\nPlease make them available within 10 business days of receiving this request. I may copy them with my own phone or scanner.\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        },
        {
          "id": "waiting",
          "when": "a written request was made less than ten business days ago",
          "settled": "They have until 10 business days after they received it.",
          "todo": "Note the date received, and wait until the period ends before claiming damages."
        },
        {
          "id": "overdue",
          "when": "ten business days have passed since a written request, or they refused",
          "settled": "A member denied access may recover actual damages or minimum damages for willful failure: $50 per calendar day up to 10 days, counted from the 11th business day after receipt of the written request. A request sent by certified mail, return receipt requested, creates a rebuttable presumption that the failure was willful.",
          "todo": "Send a follow-up stating the date they received the request; if the first one was not by certified mail, send it that way now.",
          "letter": {
            "subject": "Overdue records request",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: Records request, [your address]\n\nOn [date you sent it] I requested in writing to inspect these records: [which records]. It was received on [date received], and they have not been made available.\n\nFlorida Statutes 720.303(5) requires access within 10 business days. A member denied access is entitled to actual damages, or minimum damages of $50 per calendar day up to 10 days for a willful failure. Please give me access within [number] days.\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        }
      ]
    }
  ],
  "letter": {
    "to": "Board of Directors and Community Manager",
    "subject": "Written request to inspect official records",
    "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: Records request, [your address]\n\nUnder Florida Statutes 720.303(5), I request access to inspect and copy these official records: [which records and for what period].\n\nPlease make them available within 10 business days of receiving this request.\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
  },
  "law": "Florida Statutes 720.303 (2026), https://www.flsenate.gov/Laws/Statutes/2026/720.303\n(5) INSPECTION AND COPYING OF RECORDS. — (a) Unless otherwise provided by law or the governing documents of the association, the official records must be maintained within this state for at least 7 years and be made available to a parcel owner for inspection or photocopying within 45 miles of the community or within the county in which the association is located within 10 business days after receipt by the board or its designee of a written request from the parcel owner. This subsection may be complied with by having a copy of the official records available for inspection or copying in the community or by making the records available to a parcel owner electronically via the Internet or by allowing the records to be viewed in electronic format on a computer screen and printed upon request. If the association has a photocopy machine available where the records are maintained, it must provide parcel owners with copies on request during the inspection if the entire request is limited to no more than 25 pages. An association shall allow a member or his or her authorized representative to use a portable device, including a smartphone, tablet, portable scanner, or any other technology capable of scanning or taking photographs, to make an electronic copy of the official records in lieu of the association’s providing the member or his or her authorized representative with a copy of such records. The association may not charge a fee to a member or his or her authorized representative for the use of a portable device. (b) The failure of an association to provide access to the records within 10 business days after receipt of a written request submitted by certified mail, return receipt requested, creates a rebuttable presumption that the association willfully failed to comply with this subsection. (c) A member denied access to official records is entitled to the actual damages or minimum damages for the association’s willful failure to comply with this subsection. The minimum damages are to be $50 per calendar day up to 10 days, the calculation to begin on the 11th business day after receipt of the written request. (d) Any director or member of the board or association or a community association manager who knowingly, willfully, and repeatedly violates paragraph (a), with the intent of causing harm to the association or one or more of its members, commits a misdemeanor of the second degree, punishable as provided in s. 775.082 or s. 775.083 . For purposes of this paragraph, the term “repeatedly” means two or more violations within a 12-month period. (e) Any person who knowingly and intentionally defaces or destroys accounting records during the period in which such records are required to be maintained, or who knowingly or intentionally fails to create or maintain accounting records that are required to be created or maintained, with the intent of causing harm to the association or one or more of its members, commits a misdemeanor of the first degree, punishable as provided in s. 775.082 or s. 775.083 . (f) Any person who willfully and knowingly refuses to release or otherwise produce association records with the intent to avoid or escape detection, arrest, trial, or punishment for the commission of a crime, or to assist another person with such avoidance or escape, commits a felony of the third degree, punishable as provided in s. 775.082 , s. 775.083 , or s. 775.084 . (g) The association may adopt reasonable written rules governing the frequency, time, location, notice, records to be inspected, and manner of inspections, but may not require a parcel owner to demonstrate any proper purpose for the inspection, state any reason for the inspection, or limit a parcel owner’s right to inspect records to less than one 8-hour business day per month. The association may impose fees to cover the costs of providing copies of the official records, including the costs of copying and the costs required for personnel to retrieve and copy the records if the time spent retrieving and copying the records exceeds one-half hour and if the personnel costs do not exceed $20 per hour. Personnel costs may not be charged for records requests that result in the copying of 25 or fewer pages. The association may charge up to 25 cents per page for copies made on the association’s photocopier. If the association does not have a photocopy machine available where the records are kept, or if the records requested to be copied exceed 25 pages in length, the association may have copies made by an outside duplicating service and may charge the actual cost of copying, as supported by the vendor invoice. The association shall maintain an adequate number of copies of the recorded governing documents, to ensure their availability to members and prospective members. Notwithstanding this subsection, the following records are not accessible to members or parcel owners: 1. Any record protected by the lawyer-client privilege as described in s. 90.502 and any record protected by the work-product privilege, including, but not limited to, a record prepared by an association attorney or prepared at the attorney’s express direction which reflects a mental impression, conclusion, litigation strategy, or legal theory of the attorney or the association and which was prepared exclusively for civil or criminal litigation or for adversarial administrative proceedings or which was prepared in anticipation of such litigation or proceedings until the conclusion of the litigation or proceedings. 2. Information obtained by an association in connection with the approval of the lease, sale, or other transfer of a parcel. 3. Information an association obtains in a gated community in connection with guests’ visits to parcel owners or community residents."
};
