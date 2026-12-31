// 佛州 HOA 欠费、滞纳金、留置权：720.3085(3)-(5)。
// law 是原文照抄（州参议院官网 2026 版，2026-12-31 读）；结论里每一句都要能在原文里指出来。改法了要重做。
import type { Dish } from "../dishes";

export const flHoaDues: Dish = {
  "id": "fl-hoa-dues",
  "state": "FL",
  "matter": "Their homeowners association (not a condominium) says they owe assessments, dues, late fees, interest or collection costs, including late notices, lien or foreclosure warnings from the association or its collection lawyer; they have not been served with a filed lawsuit.",
  "point": "Whether each statutory notice came in the right order and way before fees, a lien or foreclosure.",
  "settled": "Under Florida Statutes 720.3085, unpaid assessments bear interest at the rate in the declaration or bylaws, or 18 percent simple if none is set, never compound. A late fee is allowed only if the declaration or bylaws provide it, up to the greater of $25 or 5 percent of the installment. Payments go first to interest, then late fees, then collection costs and attorney fees, then the assessment, whatever the check says.",
  "todo": "Ask for an itemized statement of account, and keep every letter and envelope.",
  "forks": [
    {
      "id": "stage",
      "ask": "What is the latest letter: a late notice, a notice of intent to record a lien, or a notice that a lien was filed and they intend to foreclose?",
      "branches": [
        {
          "id": "late",
          "when": "they are told they are behind, with no notice of intent to record a lien yet",
          "settled": "Attorney fees for a past due assessment cannot be required unless a written notice of late assessment was first mailed by first-class mail, giving 30 days to pay without those fees.",
          "todo": "If the amount is right, pay it within that window; if not, dispute it in writing with your payment records.",
          "letter": {
            "subject": "Statement of account and disputed charges",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI received your notice saying I owe [amount].\n\nPlease send an itemized statement of my account showing each assessment, interest, late fee and cost with its date. Under Florida Statutes 720.3085(3)(d), attorney fees may not be required without a written notice of late assessment giving me 30 days to pay without them.\n\n[Your payments and what you dispute]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        },
        {
          "id": "intent",
          "when": "they have a notice of intent to record a claim of lien",
          "settled": "No lien may be recorded until a written demand gives 45 days to pay, sent by registered or certified mail with return receipt and also by first-class mail.",
          "todo": "Count 45 days, check both mailings, and pay the correct amount in full within them if you can.",
          "letter": {
            "subject": "Notice of intent to record a lien",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI received your notice of intent to record a claim of lien for [amount].\n\nPlease send an itemized statement. Under Florida Statutes 720.3085(4), the demand must give me 45 days and be sent by registered or certified mail with return receipt and by first-class mail.\n\n[Your payments, what you dispute, or a payment plan you propose]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        },
        {
          "id": "foreclose",
          "when": "a lien has been recorded or they say they intend to foreclose",
          "settled": "A foreclosure action may not be brought until 45 days after notice of intent to foreclose, and that notice cannot be sent until the first 45 days have passed.",
          "todo": "Treat this as urgent: get a payoff statement now and see a Florida foreclosure or HOA lawyer before the 45 days end.",
          "letter": {
            "subject": "Lien and intent to foreclose: itemized payoff",
            "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI received notice that a claim of lien was filed and that you intend to foreclose.\n\nPlease send an itemized payoff statement, a copy of the recorded lien, and proof of how and when the earlier written demand was mailed to me.\n\n[Your payments and what you dispute]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
          }
        }
      ]
    }
  ],
  "letter": {
    "to": "Board of Directors and Community Manager",
    "subject": "Please send an itemized statement of my account",
    "text": "[today's date]\n\nTo the Board of Directors and Community Manager:\n\nRe: [your address]\n\nI have been told I owe [amount].\n\nPlease send an itemized statement of my account showing each assessment, interest, late fee and cost with its date, and copies of the notices you have mailed to me under Florida Statutes 720.3085.\n\n[Your payments and what you dispute]\n\nPlease reply in writing.\n\nSincerely,\n[your name]\n[your address]"
  },
  "law": "Florida Statutes 720.3085 (2026), https://www.flsenate.gov/Laws/Statutes/2026/720.3085\n(3) Assessments and installments on assessments that are not paid when due bear interest from the due date until paid at the rate provided in the declaration of covenants or the bylaws of the association, which rate may not exceed the rate allowed by law. If no rate is provided in the declaration or bylaws, simple interest accrues at the rate of 18 percent per year. Notwithstanding the declaration or bylaws, compound interest may not accrue on assessments and installments on assessments that are not paid when due. (a) If the declaration or bylaws so provide, the association may also charge an administrative late fee not to exceed the greater of $25 or 5 percent of the amount of each installment that is paid past the due date. (b) Any payment received by an association and accepted shall be applied first to any interest accrued, then to any administrative late fee, then to any costs and reasonable attorney fees incurred in collection, and then to the delinquent assessment. This paragraph applies notwithstanding any restrictive endorsement, designation, or instruction placed on or accompanying a payment. A late fee is not subject to the provisions of chapter 687 and is not a fine. The foregoing is applicable notwithstanding s. 673.3111 , any purported accord and satisfaction, or any restrictive endorsement, designation, or instruction placed on or accompanying a payment. The preceding sentence is intended to clarify existing law.\n(d) An association may not require payment of attorney fees related to a past due assessment without first delivering a written notice of late assessment to the parcel owner which specifies the amount owed the association and provides the parcel owner an opportunity to pay the amount owed without the assessment of attorney fees. The notice of late assessment must be sent by first-class United States mail to the owner at his or her last address as reflected in the association’s records and, if such address is not the parcel address, must also be sent by first-class United States mail to the parcel address. Notice is deemed to have been delivered upon mailing as required by this paragraph. A rebuttable presumption that an association mailed a notice in accordance with this paragraph is established if a board member, officer, or agent of the association, or a manager licensed under part VIII of chapter 468, provides a sworn affidavit attesting to such mailing. The notice must be in substantially the following form:\n(4) A homeowners’ association may not file a record of lien against a parcel for unpaid assessments unless a written notice or demand for past due assessments as well as any other amounts owed to the association pursuant to its governing documents has been made by the association. The written notice or demand must: (a) Provide the owner with 45 days following the date the notice is deposited in the mail to make payment for all amounts due, including, but not limited to, any attorney’s fees and actual costs associated with the preparation and delivery of the written demand.\n(5) The association may bring an action in its name to foreclose a lien for unpaid assessments secured by a lien in the same manner that a mortgage of real property is foreclosed and may also bring an action to recover a money judgment for the unpaid assessments without waiving any claim of lien. The action to foreclose the lien may not be brought until 45 days after the parcel owner has been provided notice of the association’s intent to foreclose and collect the unpaid amount."
};
