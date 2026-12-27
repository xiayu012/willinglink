// 招数：功能 o 到 z 和更早的独立页面里“对方不理时怎么使劲”（2026-12-27，从代码和 law-sweeps 摘的）。
// read: true 只给功能模块写进信里、且注释记着读过原文的；只在扫描里摘过一句的是 false，不能当法律用。
// holds 的键是州的全名。url 是记录在案的来源页，有的是整章。
import type { Lever } from "../types";

export default [
  {
    "id": "c-01",
    "text": "Send a formal written request to see the association's books and records. Use it when they stall or ignore you. Where the statute sets a penalty, staying silent past the deadline costs the association money.",
    "kind": "silence",
    "needs": [
      "state",
      "condo or planned community",
      "date and method of the records request",
      "what was handed over"
    ],
    "holds": {
      "California": {
        "cite": "Civil Code §5235",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-317(4.5)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Florida": {
        "cite": "Fla. Stat. §720.303(5)",
        "url": "https://www.hopb.co/florida-homeowners-association-act-chapter-720",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.31175(3)",
        "url": "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116",
        "read": true
      },
      "New Mexico": {
        "cite": "NMSA §47-16-5",
        "url": "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
        "read": true
      },
      "Utah": {
        "cite": "Utah Code §57-8a-227(5)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": true
      }
    },
    "risk": "Where the law gives fees to whoever wins (Virginia), losing means paying the association's fees.",
    "how": "send",
    "from": [
      "records",
      "virginia-records",
      "records-request",
      "records-penalty",
      "records-penalty-amounts"
    ]
  },
  {
    "id": "c-02",
    "text": "Ask a court to order the association to hand over the records. Use it after a written request was refused or ignored. In many places the association can be made to pay the cost of getting that order.",
    "kind": "above",
    "needs": [
      "state",
      "request date",
      "deadline passed",
      "whether they refused in writing or stayed silent"
    ],
    "holds": {
      "Virginia": {
        "cite": "Va. Code §55.1-1915(A)",
        "url": "https://www.hopb.co/virginia",
        "read": false
      },
      "California": {
        "cite": "Civil Code §5235",
        "url": "https://www.hopb.co/california",
        "read": true
      },
      "Texas": {
        "cite": "Tex. Prop. Code §209.005",
        "url": "https://www.hopb.co/texas",
        "read": false
      },
      "Illinois": {
        "cite": "765 ILCS 160/1-30 and 1-45; 765 ILCS 605/19",
        "url": "https://www.hopb.co/illinois",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §317A.461",
        "url": "https://www.hopb.co/minnesota",
        "read": false
      },
      "North Dakota": {
        "cite": "N.D.C.C. §10-33-80",
        "url": "https://www.hopb.co/north-dakota",
        "read": false
      },
      "Michigan": {
        "cite": "§450.2487",
        "url": "https://www.hopb.co/michigan-nonprofit-corporation-act-162-of-1982",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §14-3-1604",
        "url": "https://www.hopb.co/georgia",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §32-25.5-3-3",
        "url": "https://iga.in.gov/ic/2026/Title_32/Article_25.5.pdf",
        "read": false
      },
      "Iowa": {
        "cite": "Iowa Code §504.1604",
        "url": "https://www.hopb.co/iowa-unit-owners-associations-access-to-records-title-xii-chapter-499c",
        "read": false
      },
      "Maine": {
        "cite": "B M.R.S. §715",
        "url": "https://www.hopb.co/maine",
        "read": false
      },
      "Mississippi": {
        "cite": "Miss. Code §79-11-289",
        "url": "https://www.hopb.co/mississippi",
        "read": false
      },
      "North Carolina": {
        "cite": "N.C. Gen. Stat. §55A-16-04(c)",
        "url": "https://www.hopb.co/north-carolina",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §181.1604(3)",
        "url": "https://www.hopb.co/wisconsin",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §29-413.04",
        "url": "https://code.dccouncil.gov/us/dc/council/code/sections/42-1903.14",
        "read": false
      },
      "Kansas": {
        "cite": "Kan. Stat. Ann. §58-4616",
        "url": "https://www.hopb.co/kansas",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §421J-7(e)",
        "url": "https://www.hopb.co/hawaii",
        "read": false
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11-116(c)(1)(ii)",
        "url": "https://www.hopb.co/maryland",
        "read": false
      },
      "Oregon": {
        "cite": "ORS 100.480(11)",
        "url": "https://www.hopb.co/oregon",
        "read": false
      }
    },
    "risk": "In states where the winner gets fees, losing means paying theirs.",
    "how": "agency complaint",
    "from": [
      "records",
      "court-records"
    ]
  },
  {
    "id": "c-03",
    "text": "Take a records dispute to the state ombudsman after the association's own complaint process has given a final answer. Nothing happens automatically if the association does not respond.",
    "kind": "above",
    "needs": [
      "in Virginia",
      "internal complaint finished",
      "date of the final decision"
    ],
    "holds": {
      "Virginia": {
        "cite": "Va. Code §54.1-2354.4",
        "url": "",
        "read": true,
        "note": "only after the association's final decision, within 30 days; no source url on file"
      }
    },
    "how": "agency complaint",
    "from": [
      "virginia-records"
    ]
  },
  {
    "id": "c-04",
    "text": "Put a question to the board in writing, sent the way the statute says, when they will not answer it. In a few states the board must reply by a deadline, and silence can cost the association its attorney fees later.",
    "kind": "silence",
    "needs": [
      "state",
      "condo or planned community",
      "how and when the question was sent"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §718.112(2)(a)2",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/718.112",
        "read": true,
        "note": "condominium only"
      },
      "Washington": {
        "cite": "RCW 64.90.715",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": true
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-278(d)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.31087",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": true
      },
      "Illinois": {
        "cite": "615/35",
        "url": "https://www.hopb.co/illinois-condominium-and-common-interest-community-ombudsperson-act-765-ilcs-615",
        "read": true
      },
      "Virginia": {
        "cite": "Va. Code §54.1-2354.4",
        "url": "https://law.lis.virginia.gov/vacode/title54.1/chapter23.3/section54.1-2354.4/",
        "read": true
      },
      "Louisiana": {
        "cite": "Louisiana Homeowners Association Act, La. R.S. 9:1141.50",
        "url": "https://www.hopb.co/louisiana-homeowners-association-act-title-9-section-1141",
        "read": true
      }
    },
    "risk": "In Florida the association may limit questions to one every 30 days.",
    "how": "send",
    "from": [
      "written-answer",
      "owner-inquiry"
    ]
  },
  {
    "id": "c-05",
    "text": "Appeal when a government office does not answer a public records request. Use it when the city or a state agency goes quiet past the legal time limit.",
    "kind": "around",
    "needs": [
      "state",
      "which agency",
      "date of the request"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §36-12-40",
        "url": "https://randolphcountyal.gov/wp-content/uploads/2024/09/1.Act-2024-278-PWP.pdf",
        "read": false
      },
      "Alaska": {
        "cite": "AS 40.25.110",
        "url": "https://codes.findlaw.com/ak/title-40-public-records-and-recorders/ak-st-sect-40-25-110/",
        "read": false
      },
      "Arizona": {
        "cite": "A.R.S. §39-121.01",
        "url": "https://www.azleg.gov/ars/39/00121-01.htm",
        "read": false
      },
      "Arkansas": {
        "cite": "Ark. Code §25-19-105",
        "url": "https://media.ark.org/ag/APA-045-2026-FOIA-Handbook-22nd-Edition.pdf",
        "read": false
      },
      "California": {
        "cite": "Gov. Code §7922.530",
        "url": "https://california.public.law/codes/government_code_section_7922.535",
        "read": false
      },
      "Colorado": {
        "cite": "C.R.S. §24-72-203",
        "url": "https://colorado.public.law/statutes/crs_24-72-203",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §1-206",
        "url": "https://www.cga.ct.gov/current/pub/chap_014.htm",
        "read": false
      },
      "Delaware": {
        "cite": "29 Del. C. §10003",
        "url": "https://delcode.delaware.gov/title29/c100/index.html",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §2-532",
        "url": "https://code.dccouncil.gov/us/dc/council/code/sections/2-532",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. §119.07",
        "url": "https://www.flsenate.gov/Laws/Statutes/2025/0119.12",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §50-18-71",
        "url": "https://www.georgiaarchives.org/assets/documents/Open_Records_Act_2021.pdf",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §92F-11",
        "url": "https://www.law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-2-71-13",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §74-102",
        "url": "https://legislature.idaho.gov/statutesrules/idstat/title74/t74ch1/sect74-102/",
        "read": false
      },
      "Illinois": {
        "cite": "5 ILCS 140/3",
        "url": "https://www.ilga.gov/legislation/ilcs/ilcs3.asp?ActID=85&ChapterID=2",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §5-14-3-3",
        "url": "https://iga.in.gov/ic/2025/Title_5/Article_14/Chapter_3.pdf",
        "read": false
      },
      "Iowa": {
        "cite": "Iowa Code §22.2",
        "url": "https://www.legis.iowa.gov/docs/code/22.pdf",
        "read": false
      },
      "Kansas": {
        "cite": "K.S.A. 45-218",
        "url": "https://www.ksrevisor.org/statutes/chapters/ch45/045_002_0018.html",
        "read": false
      },
      "Kentucky": {
        "cite": "KRS 61.872",
        "url": "https://apps.legislature.ky.gov/law/acts/21RS/documents/0160.pdf",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. 44:32",
        "url": "https://legis.la.gov/LegisDocs/CLE/2023/Public_Records_Law.pdf",
        "read": false
      },
      "Maine": {
        "cite": "1 M.R.S. §408-A",
        "url": "https://legislature.maine.gov/statutes/1/title1sec408-A.html",
        "read": false
      },
      "Maryland": {
        "cite": "Md. Code, Gen. Prov. §4-201",
        "url": "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=ggp&section=4-201&enactments=false",
        "read": false
      },
      "Massachusetts": {
        "cite": "G.L. c. 66, §10",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleX/Chapter66/Section10",
        "read": false
      },
      "Michigan": {
        "cite": "MCL 15.233",
        "url": "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-15-235",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §13.03",
        "url": "https://www.revisor.mn.gov/statutes/cite/13.03",
        "read": false
      },
      "Mississippi": {
        "cite": "Miss. Code §25-61-5",
        "url": "https://codes.findlaw.com/ms/title-25-public-officers-and-employees-public-records/ms-code-sect-25-61-5/",
        "read": false
      },
      "Missouri": {
        "cite": "§610.023, RSMo",
        "url": "https://revisor.mo.gov/main/OneSection.aspx?section=610.023",
        "read": false
      },
      "Montana": {
        "cite": "MCA §2-6-1003",
        "url": "https://archive.legmt.gov/bills/mca/title_0020/chapter_0060/part_0100/section_0030/0020-0060-0100-0030.html",
        "read": false
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §84-712",
        "url": "https://nebraskalegislature.gov/laws/statutes.php?statute=84-712",
        "read": false
      },
      "Nevada": {
        "cite": "NRS 239.010",
        "url": "https://www.leg.state.nv.us/nrs/nrs-239.html",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA 91-A:4",
        "url": "https://www.gencourt.state.nh.us/rsa/html/VI/91-A/91-A-mrg.htm",
        "read": false
      },
      "New Jersey": {
        "cite": "N.J.S.A. 47:1A-5",
        "url": "https://nj.gov/grc/laws/act/Readable%20Version%20of%20OPRA%20(Sept%202024)(P.L.%202024,%20c.16).pdf",
        "read": false
      },
      "New Mexico": {
        "cite": "NMSA §14-2-8",
        "url": "https://codes.findlaw.com/nm/chapter-14-records-rules-legal-notices-oaths/nm-st-sect-14-2-11/",
        "read": false
      },
      "New York": {
        "cite": "Public Officers Law §87",
        "url": "https://newyork.public.law/laws/n.y._public_officers_law_section_87",
        "read": false
      },
      "North Carolina": {
        "cite": "G.S. §132-6",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_132.html",
        "read": false
      },
      "North Dakota": {
        "cite": "N.D.C.C. §44-04-18",
        "url": "https://ndlegis.gov/cencode/t44c04.pdf",
        "read": false
      },
      "Ohio": {
        "cite": "R.C. §149.43",
        "url": "https://codes.ohio.gov/ohio-revised-code/section-149.43",
        "read": false
      },
      "Oklahoma": {
        "cite": "51 O.S. §24A.5",
        "url": "https://www.oklegislature.gov/OK_Statutes/CompleteTitles/os51.pdf",
        "read": false
      },
      "Oregon": {
        "cite": "ORS 192.314",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors192.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "65 P.S. §67.901",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/US/HTM/2008/0/0003..HTM",
        "read": false
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §38-2-3",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE38/38-2/38-2-3.htm",
        "read": false
      },
      "South Carolina": {
        "cite": "S.C. Code §30-4-30",
        "url": "https://www.scstatehouse.gov/code/t30c004.php",
        "read": false
      },
      "South Dakota": {
        "cite": "SDCL §1-27-37",
        "url": "https://sdlegislature.gov/api/Statutes/1-27-37.html?all=true",
        "read": false
      },
      "Tennessee": {
        "cite": "Tenn. Code §10-7-503",
        "url": "https://www.mtas.tennessee.edu/reference/tennessee-public-records-statutes",
        "read": false
      },
      "Texas": {
        "cite": "Tex. Gov't Code §552.221",
        "url": "https://texas.public.law/statutes/tex._gov't_code_section_552.221",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §63G-2-204",
        "url": "https://le.utah.gov/xcode/Title63G/Chapter2/C63G-2-S204_2023050320230503.html",
        "read": false
      },
      "Vermont": {
        "cite": "1 V.S.A. §316",
        "url": "https://legislature.vermont.gov/statutes/section/01/005/00316",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code §2.2-3704",
        "url": "https://law.lis.virginia.gov/vacode/title2.2/chapter37/section2.2-3704/",
        "read": false
      },
      "Washington": {
        "cite": "RCW 42.56.070",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=42.56&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §29B-1-3",
        "url": "https://code.wvlegislature.gov/29B-1-3/",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §19.35",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/19/ii/35",
        "read": false
      },
      "Wyoming": {
        "cite": "Wyo. Stat. §16-4-202",
        "url": "https://www.wyoleg.gov/statutes/compress/title16.pdf",
        "read": false
      },
      "Puerto Rico": {
        "cite": "Act 141-2019",
        "url": "https://www.lexjuris.com/lexlex/Leyes2019/lexl2019141.htm",
        "read": false
      },
      "Guam": {
        "cite": "5 GCA §10103",
        "url": "https://www.icnl.org/research/library/guam_guamfoi/",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "1 CMC §9917",
        "url": "https://www.cnmilaw.org/pdf/cmc_section/T1/9917.pdf",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "public-records",
      "public-records-rules"
    ]
  },
  {
    "id": "c-06",
    "text": "Tell the association that a debt made only of fines cannot become a lien or be foreclosed the way they threaten. Use it when a fine has turned into a lien or foreclosure warning. It limits what they can do; unpaid dues are a different matter.",
    "kind": "silence",
    "needs": [
      "state",
      "whether the balance is only fines or includes dues",
      "condo or planned community"
    ],
    "holds": {
      "Arizona": {
        "cite": "A.R.S. §33-1807(B)",
        "url": "https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801",
        "read": true
      },
      "California": {
        "cite": "Civil Code §5725(b)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-209.5(8)(c)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Delaware": {
        "cite": "Del. C. §81-316",
        "url": "https://delcode.delaware.gov/title25/c081/sc03/",
        "read": true
      },
      "Florida": {
        "cite": "Fla. Stat. §720.305(2)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": true
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-232",
        "url": "https://gov.georgia.gov/document/2026-signed-legislation/sb-406/download",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Hawaii": {
        "cite": "HRS §421J-10.5(a)",
        "url": "https://www.hopb.co/hawaii-planned-community-associations-title-23-chapter-421j",
        "read": true
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §14-204(d)(2)",
        "url": "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=14-204&enactments=false",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.31162(6)",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": true
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47F-3-116(h)",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_47C.html",
        "read": true
      },
      "Texas": {
        "cite": "Texas Property Code §209.009",
        "url": "https://texas.public.law/statutes/tex._prop._code_section_209.009",
        "read": true
      },
      "Utah": {
        "cite": "Utah Code §57-8a-303(3)(c)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a-S303_2020051220200512.html",
        "read": true
      },
      "Washington": {
        "cite": "RCW 64.38.100(2)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": true
      }
    },
    "risk": "Unpaid dues can still be foreclosed; do not treat the whole balance as safe.",
    "how": "send",
    "from": [
      "violation-response",
      "vehicle-rule",
      "street-parking",
      "fine-lien",
      "fine-only-lien"
    ]
  },
  {
    "id": "c-07",
    "text": "Point out that the fine is above the legal cap. Use it when fines are large or piling up daily. The part over the cap cannot be collected.",
    "kind": "silence",
    "needs": [
      "state",
      "fine amount and number of days",
      "home type"
    ],
    "holds": {
      "California": {
        "cite": "California Civil Code §5850",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Colorado": {
        "cite": "Colorado Common Interest Ownership Act, C.R.S. §38-33.3-209.5",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Florida": {
        "cite": "§720.305(2)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": true
      },
      "Minnesota": {
        "cite": "B, §515B.3-102(a)(11)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-102",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.31031",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": true
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47F-3-107.1",
        "url": "https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f",
        "read": true
      },
      "Utah": {
        "cite": "Utah Code §57-8-37(2)(d)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf",
        "read": true,
        "note": "condominium only"
      },
      "Virginia": {
        "cite": "§55.1-1819(D)、§55.1-1959",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/",
        "read": true
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "fine-cap",
      "fine-caps"
    ]
  },
  {
    "id": "c-08",
    "text": "Show that the problem was fixed in time, so no fine may be imposed. Use it when you already cured the violation and they still want money.",
    "kind": "silence",
    "needs": [
      "state",
      "date it was fixed",
      "deadline in the notice",
      "whether it is a repeat"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §5855(c)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Colorado": {
        "cite": "Colorado Common Interest Ownership Act, C.R.S. §38-33.3-209.5(1.7)(b)(IV)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Florida": {
        "cite": "§720.305(2)(e)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Idaho": {
        "cite": "Idaho Code §55-3206(2)",
        "url": "https://legislature.idaho.gov/statutesrules/idstat/title55/t55ch32/sect55-3206/",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11B-111.10(b)",
        "url": "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=11B-111.10",
        "read": true
      },
      "Nevada": {
        "cite": "§116.31031(4)(b)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": true
      },
      "Ohio": {
        "cite": "§5312.11(C)(5)",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5312",
        "read": true
      },
      "Texas": {
        "cite": "§209.006(e)",
        "url": "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Utah": {
        "cite": "Utah Code §57-8a-208(2)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": true
      },
      "Virginia": {
        "cite": "Virginia Property Owners' Association Act, §55.1-1819(C)",
        "url": "https://law.lis.virginia.gov/vacode/title55.1/chapter18/section55.1-1819/",
        "read": true
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "cured-first",
      "cured-before-fine"
    ]
  },
  {
    "id": "c-09",
    "text": "Demand a hearing before any fine is collected. Use it when a fine arrived without one. In some states the association cannot collect until the hearing has been held.",
    "kind": "silence",
    "needs": [
      "state",
      "date of the notice",
      "whether a hearing was held"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-20-11",
        "url": "https://www.hopb.co/alabama-alabama-homeowners-association-act-chapter-20",
        "read": false
      },
      "Arizona": {
        "cite": "A.R.S. §33-1803",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": false
      },
      "California": {
        "cite": "Cal. Civ. Code §§5850",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-209.5",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §§47-244(a)(11)",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Delaware": {
        "cite": "Del. C. §81-302(a)(11)",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false,
        "note": "planned community / HOA only"
      },
      "District of Columbia": {
        "cite": "D.C. Code §42-1903.08(a)(11)",
        "url": "https://code.dccouncil.gov/us/dc/council/code/sections/42-1903.08",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. §720.305(2)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §514B-104(a)(11)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §55-3206(1)",
        "url": "https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Illinois": {
        "cite": "1-30(g)",
        "url": "https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §32-25.5-3-12",
        "url": "https://www.hopb.co/indiana-condominium-act-title-32-article-25",
        "read": false
      },
      "Kentucky": {
        "cite": "381.9167",
        "url": "https://www.hopb.co/kentucky-horizontal-property-law",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. 9:1123.102(11)",
        "url": "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141",
        "read": false
      },
      "Maine": {
        "cite": "M.R.S. §1603-102(a)(11)",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11B-111.10",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-102(a)(11)",
        "url": "https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Missouri": {
        "cite": "RSMo §448.3-102(1)(11)",
        "url": "https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448",
        "read": false
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §76-860(a)(11)",
        "url": "https://www.hopb.co/nebraska-condominium-act-chapter-76",
        "read": false
      },
      "Nevada": {
        "cite": "NRS 116.31031",
        "url": "https://www.hopb.co/nevada-condominium-hotel-act-chapter-116b",
        "read": false,
        "note": "planned community / HOA only"
      },
      "New Mexico": {
        "cite": "NMSA §47-16-18",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47F-3-107.1",
        "url": "https://www.hopb.co/north-carolina-hoa-laws-condominium-act-chapter-47c",
        "read": false
      },
      "Ohio": {
        "cite": "Ohio Rev. Code §5312.11",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5311",
        "read": false
      },
      "Oregon": {
        "cite": "ORS 94.630(1)(n)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "Pa.C.S. §5302(a)(11)",
        "url": "https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf",
        "read": false
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §34-36.1-3.02(a)(11)",
        "url": "https://webserver.rilegislature.gov/statutes/title34/34-36.1/34-iii/34-36.1-3.02.htm",
        "read": false
      },
      "Tennessee": {
        "cite": "Tenn. Code §66-27-402(a)(11)",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false
      },
      "Texas": {
        "cite": "Tex. Prop. Code §§209.006",
        "url": "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §57-8a-208",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": false
      },
      "Vermont": {
        "cite": "A V.S.A. §3-102(a)(11)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1819",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter21/",
        "read": false
      },
      "Washington": {
        "cite": "RCW 64.38.020(11)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §36B-3-102(a)(11)",
        "url": "https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Northern Mariana Islands": {
        "cite": "CMC §6302(a)(11)",
        "url": "https://cnmilaw.gov/commonwealth-code",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "fine-dispute-states",
      "fine-dispute"
    ]
  },
  {
    "id": "c-10",
    "text": "Ask the association to show where its documents give it the power to fine at all. Use it when you doubt that power exists. If they cannot show it, the fine has no footing, though only a court can force the point.",
    "kind": "above",
    "needs": [
      "state",
      "whether the documents contain a fining clause"
    ],
    "holds": {
      "Georgia": {
        "cite": "Georgia Property Owners' Association Act, O.C.G.A. §44-3-223",
        "url": "https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §55-3206(1)",
        "url": "https://legislature.idaho.gov/statutesrules/idstat/title55/t55ch32/sect55-3206/",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Michigan": {
        "cite": "MCL §559.206(c)",
        "url": "https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf",
        "read": false,
        "note": "condominium only"
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-15(f)",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false,
        "note": "condominium only"
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1819(B)",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "fining-power"
    ]
  },
  {
    "id": "c-11",
    "text": "Point out that a rule was never recorded or filed as the law requires. Use it when a rule seems to come out of nowhere. In some states an unfiled rule has no effect.",
    "kind": "silence",
    "needs": [
      "state",
      "whether the county or registry has the rule on file"
    ],
    "holds": {
      "Texas": {
        "cite": "Tex. Prop. Code §202.006",
        "url": "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm",
        "read": true
      },
      "South Carolina": {
        "cite": "S.C. Code §27-30-130",
        "url": "https://www.scstatehouse.gov/code/t27c030.php",
        "read": true
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11B-112(c)",
        "url": "https://mgaleg.maryland.gov/2026RS/Statute_Web/grp/11B-112.pdf",
        "read": true
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-223 and §44-3-76",
        "url": "https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6",
        "read": true
      },
      "Nevada": {
        "cite": "NRS §116.31031(4)(a)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": true
      },
      "California": {
        "cite": "Cal. Civ. Code §4350(d)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      }
    },
    "how": "self",
    "from": [
      "rules-vote",
      "violation-response",
      "rules-recorded"
    ]
  },
  {
    "id": "c-12",
    "text": "Point out that an amendment to the governing documents was never recorded, so it is not yet in effect. Use it when they enforce a changed rule against you.",
    "kind": "silence",
    "needs": [
      "state",
      "condo or planned community",
      "whether the amendment was recorded"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-8A-217(c)",
        "url": "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a",
        "read": false,
        "note": "condominium only"
      },
      "Alaska": {
        "cite": "Alaska Stat. §34.08.250(c)",
        "url": "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995",
        "read": false
      },
      "Arizona": {
        "cite": "A.R.S. §33-1227(C)",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": false,
        "note": "condominium only"
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-217(3)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-236(c)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-217(c)",
        "url": "https://delcode.delaware.gov/title25/c081/sc02/",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. §718.110(3)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-93",
        "url": "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §55-1506",
        "url": "https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15",
        "read": false,
        "note": "condominium only"
      },
      "Illinois": {
        "cite": "765 ILCS 605/17(a)",
        "url": "https://ilga.gov/Legislation/ILCS/Articles?ActID=2200&ChapterID=62",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §32-25-8-3(b)",
        "url": "https://iga.in.gov/ic/2026/Title_32/Article_25.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Kansas": {
        "cite": "K.S.A. §58-3115(a)",
        "url": "https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31",
        "read": false,
        "note": "condominium only"
      },
      "Maine": {
        "cite": "33 M.R.S. §1602-117(c)",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false,
        "note": "condominium only"
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11-103(c)",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": false,
        "note": "condominium only"
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.2-118(c)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B/full",
        "read": false
      },
      "Missouri": {
        "cite": "Mo. Rev. Stat. §448.2-117",
        "url": "https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448",
        "read": false,
        "note": "condominium only"
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §76-854(c)",
        "url": "https://nebraskalegislature.gov/laws/laws-index/chap76-full.html",
        "read": false,
        "note": "condominium only"
      },
      "Nevada": {
        "cite": "NRS §116.2117(3)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA §356-B:34",
        "url": "https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm",
        "read": false,
        "note": "condominium only"
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-9(j)",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false,
        "note": "condominium only"
      },
      "New Mexico": {
        "cite": "NMSA §47-7B-17(C)",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false,
        "note": "condominium only"
      },
      "New York": {
        "cite": "Real Property Law §339-s(1)",
        "url": "https://newyork.public.law/laws/n.y._real_property_law_article_9-b",
        "read": false,
        "note": "condominium only"
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47C-2-117(c)",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_47C.html",
        "read": false
      },
      "Ohio": {
        "cite": "Ohio Rev. Code §5312.05(A)",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5312",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Oregon": {
        "cite": "ORS §100.135(2)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false,
        "note": "condominium only"
      },
      "Pennsylvania": {
        "cite": "68 Pa.C.S. §3219(c)",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.032..HTM",
        "read": false
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §34-36-12(a)",
        "url": "https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Tennessee": {
        "cite": "Tenn. Code §66-27-317(c)",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false,
        "note": "condominium only"
      },
      "Utah": {
        "cite": "Utah Code §57-8-12(1)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.xml",
        "read": false,
        "note": "condominium only"
      },
      "Vermont": {
        "cite": "27A V.S.A. §2-117(c)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/002",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1934(D)",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.90.285(3)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §36B-2-117(c)",
        "url": "https://code.wvlegislature.gov/email/36B/",
        "read": false
      }
    },
    "how": "self",
    "from": [
      "rules-vote",
      "pet-rule",
      "rental-request",
      "shared-bill",
      "amendment-recorded"
    ]
  },
  {
    "id": "c-13",
    "text": "Raise the time limit for suing when the thing they complain about has stood for years. Use it for fences, sheds and other built things, not for fines. You have to raise it yourself if they sue.",
    "kind": "silence",
    "needs": [
      "state",
      "when it was built",
      "whether it is a built structure"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §6-2-34(6)",
        "url": "https://law.justia.com/cases/alabama/court-of-appeals-civil/2016/2150365.html",
        "read": false,
        "note": "rests on case law"
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-123(2)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §52-575a",
        "url": "https://codes.findlaw.com/ct/title-52-civil-actions/ct-gen-st-sect-52-575a/",
        "read": true
      },
      "Florida": {
        "cite": "§95.11(2)(b)",
        "url": "https://law.justia.com/cases/florida/fourth-district-court-of-appeal/2009/4d08-2517-op.html",
        "read": false,
        "note": "rests on case law"
      },
      "Georgia": {
        "cite": "O.C.G.A. §9-3-29",
        "url": "https://codes.findlaw.com/ga/title-9-civil-practice/ga-code-sect-9-3-29/",
        "read": true
      },
      "Louisiana": {
        "cite": "Civil Code article 781",
        "url": "https://www.legis.la.gov/Legis/Law.aspx?d=110976",
        "read": true
      },
      "New York": {
        "cite": "New York RPAPL §2001",
        "url": "https://nysenate.gov/legislation/laws/RPA/2001",
        "read": true
      },
      "North Carolina": {
        "cite": "N.C. Gen. Stat. §1-50(a)(3)",
        "url": "https://cite.case.law/nc-app/134/645/",
        "read": false,
        "note": "rests on case law"
      },
      "Texas": {
        "cite": "Rem. Code §16.051",
        "url": "https://law.justia.com/cases/texas/third-court-of-appeals/2002/11292.html",
        "read": false,
        "note": "rests on case law"
      }
    },
    "risk": "Fines may still be issued.",
    "how": "send",
    "from": [
      "old-restrictions",
      "violation-response",
      "too-late",
      "too-late-to-sue"
    ]
  },
  {
    "id": "c-14",
    "text": "Say the rule must be enforced evenly and list the similar cases left alone. Use it when only you are cited. Nothing happens automatically, but a court may refuse to back selective enforcement.",
    "kind": "above",
    "needs": [
      "state",
      "dated photos of the similar cases"
    ],
    "holds": {
      "Connecticut": {
        "cite": "Interest Ownership Act, Conn. Gen. Stat. §47-244(h)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "Del. C. §81-302",
        "url": "https://delcode.delaware.gov/title25/c081/sc03/",
        "read": false
      },
      "Florida": {
        "cite": "§720.3035(1)(a)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Kansas": {
        "cite": "Rights Act, K.S.A. §58-4608(c)",
        "url": "https://ksrevisor.gov/statutes/chapters/ch58/058_046_0008.html",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. §9:1141.50(F)",
        "url": "https://www.hopb.co/louisiana-homeowners-association-act-title-9-section-1141",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Nevada": {
        "cite": "§116.3102(4)",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §57-8a-213(3)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": false
      },
      "Vermont": {
        "cite": "A V.S.A. §3-102(h)",
        "url": "https://legislature.vermont.gov/statutes/section/27A/003/00102",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.90.405(9)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      }
    },
    "risk": "Naming neighbors can sour relations.",
    "how": "send",
    "from": [
      "violation-response",
      "enforcement-standard",
      "equal-enforcement"
    ]
  },
  {
    "id": "c-15",
    "text": "Rely on the law that protects work vehicles when the association bans yours from your own parking. The ban then cannot be enforced against that vehicle.",
    "kind": "silence",
    "needs": [
      "state",
      "kind of vehicle and whose",
      "where it is parked"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.3075(3)(d)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": true
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-107(f)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-107",
        "read": true
      },
      "Utah": {
        "cite": "Utah Code §57-8a-218(20) and §57-8a-212(4)(f)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": true
      },
      "Arizona": {
        "cite": "A.R.S. §33-1809(A)",
        "url": "https://www.azleg.gov/ars/33/01809.htm",
        "read": true
      },
      "Nevada": {
        "cite": "NRS §116.350(3)",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": true
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-106.5(1)(d)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "New Jersey": {
        "cite": "N.J.S.A. §45:22A-48.5",
        "url": "https://www.hopb.co/new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21",
        "read": true
      },
      "Illinois": {
        "cite": "765 ILCS 160/1-73",
        "url": "https://www.ilga.gov/legislation/ILCS/details?ActID=3273&ActName=Common+Interest+Community+Association+Act",
        "read": true
      }
    },
    "how": "send",
    "from": [
      "vehicle-rule",
      "street-parking",
      "work-vehicle",
      "work-vehicles"
    ]
  },
  {
    "id": "c-16",
    "text": "Point out that the association has no authority over a public street. Use it when you are fined for parking there; a fine without authority does not stand.",
    "kind": "silence",
    "needs": [
      "state",
      "whether the street is public",
      "whether the community is gated"
    ],
    "holds": {
      "Arizona": {
        "cite": "A.R.S. §33-1818",
        "url": "https://www.azleg.gov/ars/33/01818.htm",
        "read": true
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-106.5(1)(d.5)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": true
      },
      "Florida": {
        "cite": "Fla. Stat. §720.3075(3)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": true
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-107(f)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-107",
        "read": true
      },
      "Nevada": {
        "cite": "NRS §116.350",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": true
      },
      "Utah": {
        "cite": "§57-8a-218(22)(b)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": true
      }
    },
    "risk": "Does not apply to private streets.",
    "how": "send",
    "from": [
      "street-parking",
      "street-authority",
      "public-street-parking"
    ]
  },
  {
    "id": "c-17",
    "text": "Rely on the law that lets an owner install a security camera at home. Use it when the association forbids one; the ban cannot be enforced where the law applies.",
    "kind": "silence",
    "needs": [
      "state",
      "whether the camera sits on your own property"
    ],
    "holds": {
      "Texas": {
        "cite": "Tex. Prop. Code §202.023(b)",
        "url": "https://tcss.legis.texas.gov/Docs/PR/htm/PR.202.htm",
        "read": true
      },
      "Utah": {
        "cite": "Utah Code §57-8a-218(22)(a)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": true
      }
    },
    "risk": "A camera that records neighbors raises a separate privacy issue.",
    "how": "send",
    "from": [
      "violation-response",
      "security-camera",
      "security-cameras"
    ]
  },
  {
    "id": "c-18",
    "text": "Point out that the late fee or interest is above what the law allows. Use it when charges keep growing. The excess cannot be collected.",
    "kind": "silence",
    "needs": [
      "state",
      "principal owed and late charges"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-8A-315(b)",
        "url": "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a",
        "read": false,
        "note": "condominium only"
      },
      "Alaska": {
        "cite": "Alaska Stat. §34.08.460(b)",
        "url": "https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08",
        "read": false
      },
      "Arizona": {
        "cite": "Ariz. Rev. Stat. §33-1803(A)",
        "url": "https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801",
        "read": false
      },
      "Arkansas": {
        "cite": "Ark. Code §18-13-116(b)(4)",
        "url": "https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13",
        "read": false,
        "note": "condominium only"
      },
      "California": {
        "cite": "Civil Code §5650(b)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-209.5",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-257(b)",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-315(b)",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §42-1903.12(e)",
        "url": "https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19",
        "read": false,
        "note": "condominium only"
      },
      "Florida": {
        "cite": "Fla. Stat. §720.3085(3)(a)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2025/Chapter720/All",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-232(b)",
        "url": "https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6",
        "read": false
      },
      "Hawaii": {
        "cite": "Haw. Rev. Stat. §514B-144(b)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false,
        "note": "condominium only"
      },
      "Kentucky": {
        "cite": "KRS §381.796(4)",
        "url": "https://www.hopb.co/kentucky-planned-community-act",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. §9:1146(C)",
        "url": "https://www.legis.la.gov/legis/Law.aspx?d=106639",
        "read": false
      },
      "Maine": {
        "cite": "33 M.R.S. §1603-115(b)",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false,
        "note": "condominium only"
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11B-112.1",
        "url": "https://www.hopb.co/maryland-homeowners-association-act-title-11b",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-102(a)(17) and (18)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-102",
        "read": false
      },
      "Missouri": {
        "cite": "Mo. Rev. Stat. §448.3-115(2)",
        "url": "https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448",
        "read": false,
        "note": "condominium only"
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §76-873(b)",
        "url": "https://www.hopb.co/nebraska-condominium-act-chapter-76",
        "read": false,
        "note": "condominium only"
      },
      "Nevada": {
        "cite": "NRS §116.3115(3)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": false
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-15",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false,
        "note": "condominium only"
      },
      "New Mexico": {
        "cite": "NMSA §47-7C-15(B)",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false,
        "note": "condominium only"
      },
      "North Carolina": {
        "cite": "N.C. Gen. Stat. §47F-3-102(11)",
        "url": "https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "2 CMC §6314(b)",
        "url": "https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Ohio": {
        "cite": "Ohio Rev. Code §5312.10(B)",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5312",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Oregon": {
        "cite": "ORS §94.630(1)(n)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "68 Pa.C.S. §5314(b)",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.053..HTM",
        "read": false
      },
      "Puerto Rico": {
        "cite": "Act 129-2020, Section 59",
        "url": "https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §34-36.1-3.15(b)",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.15.htm",
        "read": false,
        "note": "condominium only"
      },
      "Tennessee": {
        "cite": "Tenn. Code §66-27-414(b)",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false,
        "note": "condominium only"
      },
      "Utah": {
        "cite": "Utah Code §57-8a-201",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": false
      },
      "Vermont": {
        "cite": "27A V.S.A. §3-115(b)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1824",
        "url": "https://law.lis.virginia.gov/vacode/title55.1/chapter18/section55.1-1824/",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.38.100 and §64.90.485",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.38&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §36B-3-115(b)",
        "url": "https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §703.165(6)",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/703/165",
        "read": false,
        "note": "condominium only"
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "late-fee-limits",
      "late-fees"
    ]
  },
  {
    "id": "c-19",
    "text": "Ask in writing for internal dispute resolution, a face-to-face meeting the association may not refuse. It is for owners, not tenants, and costs nothing.",
    "kind": "silence",
    "needs": [
      "in California",
      "you are the owner"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §5915",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true,
        "note": "owners only"
      }
    },
    "how": "send",
    "from": [
      "repair",
      "violation-response",
      "vehicle-rule",
      "fine-dispute"
    ]
  },
  {
    "id": "c-20",
    "text": "Pay the disputed charge under written protest so it stops growing, then ask a small claims court for it back. Use it when you do not accept the charge but fear it piling up.",
    "kind": "around",
    "needs": [
      "in California",
      "kind of charge"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §5658(a)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false,
        "note": "assessment disputes"
      }
    },
    "risk": "You pay first and may not get it back.",
    "how": "send",
    "from": [
      "violation-response",
      "fine-dispute"
    ]
  },
  {
    "id": "c-21",
    "text": "Check whether the law the other side cites even applies to a community as small or old as yours. Use it when they rely on a state act. It can also cut the other way and take a protection from you.",
    "kind": "above",
    "needs": [
      "state",
      "number of homes",
      "year the community was created"
    ],
    "holds": {
      "Colorado": {
        "cite": "§38-33.3-116",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Alaska": {
        "cite": "§34.08.030",
        "url": "https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08",
        "read": false
      },
      "Connecticut": {
        "cite": "§47-215",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": false
      },
      "Vermont": {
        "cite": "§1-203",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/001",
        "read": false
      },
      "West Virginia": {
        "cite": "§36B-1-203",
        "url": "https://code.wvlegislature.gov/36B-1/",
        "read": false
      },
      "Delaware": {
        "cite": "§81-118",
        "url": "https://delcode.delaware.gov/title25/c081/sc01/",
        "read": false
      },
      "North Carolina": {
        "cite": "§47F-1-102(b)",
        "url": "https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f",
        "read": false
      },
      "Pennsylvania": {
        "cite": "68 Pa.C.S. §5102",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.051..HTM",
        "read": false
      },
      "Minnesota": {
        "cite": "§515B.1-102(e)(3)",
        "url": "https://www.revisor.mn.gov/statutes/2025/cite/515B/full",
        "read": false
      }
    },
    "risk": "The exemption can also take away a protection you were relying on.",
    "how": "self",
    "from": [
      "small-community-exemption"
    ]
  },
  {
    "id": "c-22",
    "text": "Serve a statutory notice that forces the association to sue on its lien or lose it. Use it when a lien sits on your home and they never file. If they do not sue in time the lien dies, but the debt remains and they may sue at once.",
    "kind": "silence",
    "needs": [
      "Florida or Indiana",
      "condo or planned community",
      "date the lien was recorded"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.3085(1)(b) and §718.116(5)(c)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/720.3085",
        "read": true,
        "note": "90 days; notice goes out through the clerk of court"
      },
      "Indiana": {
        "cite": "Ind. Code §32-28-14-9 and §32-25-6-3(b)",
        "url": "https://iga.in.gov/ic/2026/Title_32.html",
        "read": true,
        "note": "HOA one year; condominium 30 days (two statutes read together, doubtful)"
      }
    },
    "risk": "They may sue at once; the loser pays fees; the debt does not go away; in a Florida condominium the recorded notice counts as the 45-day pre-foreclosure warning.",
    "how": "send",
    "from": [
      "contest-lien",
      "lien-deadline",
      "lien-contest"
    ]
  },
  {
    "id": "c-23",
    "text": "Go after an illegal tow: written demand, police report, card dispute or small claims. Use it right after your car is taken. In some states a wrongful tow costs the company extra damages.",
    "kind": "around",
    "needs": [
      "state",
      "time, place and company of the tow",
      "whether signs were posted"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Veh. Code §22658",
        "url": "https://california.public.law/codes/ca_veh_code_section_22658",
        "read": true
      },
      "Florida": {
        "cite": "Fla. Stat. §715.07",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/715.07",
        "read": true
      },
      "Texas": {
        "cite": "Tex. Occ. Code §2308.452-.458",
        "url": "https://texas.public.law/statutes/tex._occ._code_section_2308.252",
        "read": true
      }
    },
    "how": "send",
    "from": [
      "tow-notice",
      "towing"
    ]
  },
  {
    "id": "c-24",
    "text": "Send the statutory offer to mediate before suing. Use it when the other side ignores you and a lawsuit is near. In some states not answering counts as refusing and hurts them later.",
    "kind": "silence",
    "needs": [
      "state",
      "type of dispute",
      "date of delivery"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.311(2)(b)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": true,
        "note": "20 days; not for collections or fines"
      },
      "California": {
        "cite": "Cal. Civ. Code §5935",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true,
        "note": "30 days"
      },
      "Oregon": {
        "cite": "ORS 94.630",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": true,
        "note": "10 days"
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §703.245",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf",
        "read": true,
        "note": "10 business days"
      },
      "Indiana": {
        "cite": "Ind. Code §32-25.5-5",
        "url": "https://www.hopb.co/indiana-condominium-act-title-32-article-25",
        "read": true,
        "note": "10 business days"
      }
    },
    "risk": "Fees are shared and it may prompt them to sue.",
    "how": "send",
    "from": [
      "presuit-offer",
      "dispute-channel"
    ]
  },
  {
    "id": "c-25",
    "text": "Have a lawyer ask a court for an emergency order to stop a foreclosure, demolition or work that is about to start. It needs a lawyer and usually a bond that can be lost.",
    "kind": "above",
    "needs": [
      "state",
      "date they plan to act",
      "what could not be undone afterwards"
    ],
    "holds": {
      "Alabama": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/al/rule-65/",
        "read": false
      },
      "Alaska": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/ak/rule-65/",
        "read": false
      },
      "Arizona": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/arizona/arizona-civil-procedure/rule-65",
        "read": false
      },
      "Arkansas": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/ar/rule-65/",
        "read": false
      },
      "California": {
        "cite": "Code of Civil Procedure §527 and §529",
        "url": "https://california.public.law/codes/code_of_civil_procedure_section_529",
        "read": false
      },
      "Colorado": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/co/rule-65/",
        "read": false
      },
      "Connecticut": {
        "cite": "General Statutes §52-471 to §52-473",
        "url": "https://www.cga.ct.gov/current/pub/chap_916.htm",
        "read": false
      },
      "Delaware": {
        "cite": "Court of Chancery Rule 65",
        "url": "https://www.courtrules.net/delaware/delaware-chancery/rule-65",
        "read": false
      },
      "District of Columbia": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/dc/rule-65/",
        "read": false
      },
      "Florida": {
        "cite": "Rule of Civil Procedure 1.610",
        "url": "https://floridarules.net/civil-procedure/rule-1-610-injunctions",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §9-11-65",
        "url": "https://rulesofcivilprocedure.com/ga/9-11-65/",
        "read": false
      },
      "Hawaii": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/hi/rule-65/",
        "read": false
      },
      "Idaho": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://isc.idaho.gov/node/1984",
        "read": false
      },
      "Illinois": {
        "cite": "735 ILCS 5/11-101 and 5/11-103",
        "url": "https://www.ilga.gov/legislation/ilcs/documents/073500050K11-103.htm",
        "read": false
      },
      "Indiana": {
        "cite": "Trial Rule 65",
        "url": "https://rules.incourts.gov/Content/trial/rule65/current.htm",
        "read": false
      },
      "Iowa": {
        "cite": "Rules of Civil Procedure 1.1507 and 1.1508",
        "url": "https://rulesofcivilprocedure.com/ia/rule-1-1508/",
        "read": false
      },
      "Kansas": {
        "cite": "K.S.A. §60-903 and §60-905",
        "url": "https://www.courtrules.net/kansas/kansas-civil-procedure/section-60-905",
        "read": false
      },
      "Kentucky": {
        "cite": "Rules of Civil Procedure 65.03 and 65.05",
        "url": "https://rulesofcivilprocedure.com/ky/rule-65.05/",
        "read": false
      },
      "Louisiana": {
        "cite": "Code of Civil Procedure articles 3603 and 3610",
        "url": "https://legis.la.gov/legis/Law.aspx?d=111813",
        "read": false
      },
      "Maine": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/me/rule-65/",
        "read": false
      },
      "Maryland": {
        "cite": "Rules 15-503 and 15-504",
        "url": "https://www.courtrules.net/maryland/maryland-special-proceedings/rule-15-503",
        "read": false
      },
      "Massachusetts": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-65-injunctions",
        "read": false
      },
      "Michigan": {
        "cite": "Court Rule 3.310",
        "url": "https://www.courtrules.net/michigan/michigan-court-rules/rule-3-310",
        "read": false
      },
      "Minnesota": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/minnesota/minnesota-civil-procedure/rule-65",
        "read": false
      },
      "Mississippi": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/ms/rule-65/",
        "read": false
      },
      "Missouri": {
        "cite": "Rule of Civil Procedure 92.02",
        "url": "https://rulesofcivilprocedure.com/mo/rule-92-02/",
        "read": false
      },
      "Montana": {
        "cite": "Code §27-19-306 and §27-19-315",
        "url": "https://mca.legmt.gov/bills/1999/mca/27/19/27-19-306.htm",
        "read": false
      },
      "Nebraska": {
        "cite": "Revised Statutes §25-1064 and §25-1067",
        "url": "https://nebraskalegislature.gov/laws/statutes.php?statute=25-1067",
        "read": false
      },
      "Nevada": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/nevada/nevada-civil-procedure/rule-65",
        "read": false
      },
      "New Hampshire": {
        "cite": "Superior Court Civil Rule 48",
        "url": "https://www.courts.nh.gov/rules-superior-court-state-new-hampshire/civil-rules/rule-48-injunctions",
        "read": false
      },
      "New Jersey": {
        "cite": "Rules 4:52-1 and 4:52-3",
        "url": "https://www.courtrules.net/new_jersey/new-jersey-civil/rule-4-52-3",
        "read": false
      },
      "New Mexico": {
        "cite": "Rule 1-066",
        "url": "https://rulesofcivilprocedure.com/nm/rule-1-066/",
        "read": false
      },
      "New York": {
        "cite": "Civil Practice Law and Rules 6312 and 6313",
        "url": "https://nysenate.gov/legislation/laws/CVP/6313",
        "read": false
      },
      "North Carolina": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_1A/GS_1A-1,_Rule_65.pdf",
        "read": false
      },
      "North Dakota": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.ndcourts.gov/legal-resources/rules/ndrcivp/65",
        "read": false
      },
      "Ohio": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/ohio/ohio-civil-procedure/rule-65",
        "read": false
      },
      "Oklahoma": {
        "cite": "Title 12, §1384.1 and §1392",
        "url": "https://www.courtrules.net/oklahoma/oklahoma-civil-procedure/section-1392",
        "read": false
      },
      "Oregon": {
        "cite": "Rules of Civil Procedure 79 and 82",
        "url": "https://oregon.public.law/rules-of-civil-procedure/orcp-82-security-bonds-and-undertakings-justification-of-sureties/",
        "read": false
      },
      "Pennsylvania": {
        "cite": "Rule of Civil Procedure 1531",
        "url": "https://rulesofcivilprocedure.com/pa/rule-1531/",
        "read": false
      },
      "Rhode Island": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/rhode_island/rhode-island-superior-civil-procedure/rule-65",
        "read": false
      },
      "South Carolina": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/south_carolina/sc-civil-procedure/rule-65",
        "read": false
      },
      "South Dakota": {
        "cite": "Codified Laws §15-6-65",
        "url": "https://rulesofcivilprocedure.com/sd/rule-15-6-65/",
        "read": false
      },
      "Tennessee": {
        "cite": "Rules of Civil Procedure 65.03 to 65.05",
        "url": "https://rulesofcivilprocedure.com/tn/rule-65/",
        "read": false
      },
      "Texas": {
        "cite": "Rules of Civil Procedure 680 and 684",
        "url": "https://rulesofcivilprocedure.com/tx/rule-684/",
        "read": false
      },
      "Utah": {
        "cite": "Rule of Civil Procedure 65A",
        "url": "https://legacy.utcourts.gov/rules/view.php?rule=65A&type=urcp",
        "read": false
      },
      "Vermont": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/vt/rule-65/",
        "read": false
      },
      "Virginia": {
        "cite": "Code §8.01-624, §8.01-628, §8.01-629 and §8.01-631",
        "url": "https://law.lis.virginia.gov/vacodefull/title8.01/chapter24/",
        "read": false
      },
      "Washington": {
        "cite": "Superior Court Civil Rule 65",
        "url": "https://rulesofcivilprocedure.com/wa/rule-65/",
        "read": false
      },
      "West Virginia": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/wv/rule-65/",
        "read": false
      },
      "Wisconsin": {
        "cite": "Statutes §813.02 and §813.06",
        "url": "https://docs.legis.wisconsin.gov/document/statutes/813",
        "read": false
      },
      "Wyoming": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://rulesofcivilprocedure.com/wy/rule-65/",
        "read": false
      },
      "Puerto Rico": {
        "cite": "Rules of Civil Procedure 57.1 and 57.4",
        "url": "https://rulesofcivilprocedure.com/pr/rule-57.4/",
        "read": false
      },
      "Guam": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/guam/guam-civil-procedure/rule-65",
        "read": false
      },
      "U.S. Virgin Islands": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/us_virgin_islands/virgin-islands-civil-procedure/rule-65",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "Rule of Civil Procedure 65",
        "url": "https://www.courtrules.net/northern_mariana_islands/northern-mariana-islands-civil-procedure/rule-65",
        "read": false
      },
      "American Samoa": {
        "cite": "A.S.C.A. §43.1301, §43.1304 and §43.1309",
        "url": "https://asbar.org/code-annotated/43-1309-undertaking-justification-of-sureties-termination-of-injunction-for-insufficient-sureties/",
        "read": false
      }
    },
    "risk": "The bond can be lost and the loser may pay fees.",
    "how": "self",
    "from": [
      "urgent-stop",
      "urgent-stop-states",
      "urgent-stop-orders"
    ]
  },
  {
    "id": "c-26",
    "text": "Ask a court to order the annual meeting or election that the board will not hold. In many states the association pays the cost of that order.",
    "kind": "above",
    "needs": [
      "state",
      "date of the last annual meeting"
    ],
    "holds": {
      "Arizona": {
        "cite": "A.R.S. §10-3703",
        "url": "https://www.azleg.gov/ars/10/03703.htm",
        "read": false
      },
      "California": {
        "cite": "Civil Code §4365",
        "url": "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CORP&sectionNum=7510.",
        "read": false
      },
      "Delaware": {
        "cite": "8 Del. C. §215(d)",
        "url": "https://delcode.delaware.gov/title8/c001/sc07/index.html",
        "read": false
      },
      "Illinois": {
        "cite": "805 ILCS 105/107.05(b)",
        "url": "https://www.ilga.gov/legislation/ilcs/ilcs3.asp?ActID=2280",
        "read": false
      },
      "Michigan": {
        "cite": "MCL §450.2402",
        "url": "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-450-2402",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §317A.434",
        "url": "https://www.revisor.mn.gov/statutes/cite/317A.434",
        "read": false
      },
      "Missouri": {
        "cite": "RSMo §355.241",
        "url": "https://revisor.mo.gov/main/OneSection.aspx?section=355.241",
        "read": false
      },
      "North Carolina": {
        "cite": "G.S. 55A-7-03",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_55A/GS_55A-7-03.html",
        "read": false
      },
      "Oregon": {
        "cite": "ORS 65.207",
        "url": "https://oregon.public.law/statutes/ors_65.207",
        "read": false
      },
      "South Carolina": {
        "cite": "S.C. Code §33-31-703",
        "url": "https://www.scstatehouse.gov/code/t33c031.php",
        "read": false
      },
      "Texas": {
        "cite": "Property Code §209.014",
        "url": "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §16-6a-703",
        "url": "https://le.utah.gov/xcode/Title16/Chapter6A/16-6a-S703.html",
        "read": false
      },
      "Virginia": {
        "cite": "Code of Virginia §55.1-1819",
        "url": "https://law.lis.virginia.gov/vacode/title13.1/chapter10/section13.1-840/",
        "read": false
      },
      "Washington": {
        "cite": "RCW 24.03A.400",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=24.03A.400",
        "read": false
      },
      "Arkansas": {
        "cite": "Ark. Code §4-33-703",
        "url": "https://www.hopb.co/arkansas-nonprofit-corporation-act-of-1993-title-4-chapter-33",
        "read": false
      },
      "Colorado": {
        "cite": "C.R.S. §7-127-103",
        "url": "https://colorado.public.law/statutes/crs_7-127-103",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §33-1063",
        "url": "https://www.cga.ct.gov/current/pub/chap_602.htm",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §29-405.03",
        "url": "https://code.dccouncil.gov/us/dc/council/code/sections/29-405.03",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §14-3-703",
        "url": "https://law.onecle.com/georgia/title-14/14-3-703.html",
        "read": false
      },
      "Hawaii": {
        "cite": "Haw. Rev. Stat. §414D-103",
        "url": "https://www.hopb.co/hawaii-nonprofit-corporations-act-title-23-chapter-414d",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §30-30-503",
        "url": "https://legislature.idaho.gov/statutesrules/idstat/title30/t30ch30/sect30-30-503/",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §23-17-10-3",
        "url": "https://iga.in.gov/ic/2025/Title_23/Article_17/Chapter_10.pdf",
        "read": false
      },
      "Iowa": {
        "cite": "Iowa Code §504.703",
        "url": "https://www.legis.iowa.gov/docs/code/504.703.pdf",
        "read": false
      },
      "Mississippi": {
        "cite": "Miss. Code §79-11-201",
        "url": "https://www.hopb.co/mississippi-nonprofit-corporation-act-title-79-chapter-11",
        "read": false
      },
      "Montana": {
        "cite": "Mont. Code, Title 35, Chapter 2 (nonprofit meetings)",
        "url": "https://www.hopb.co/montana-nonprofit-corporation-act-title-35-chapter-2",
        "read": false
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §21-1953",
        "url": "https://nebraskalegislature.gov/laws/statutes.php?statute=21-1953",
        "read": false
      },
      "North Dakota": {
        "cite": "N.D.C.C. §10-33-67",
        "url": "https://ndlegis.gov/cencode/t10c33.pdf",
        "read": false
      },
      "Tennessee": {
        "cite": "Tenn. Code §48-57-103",
        "url": "https://www.hopb.co/tennessee-nonprofit-corporation-act-title-48",
        "read": false
      },
      "Vermont": {
        "cite": "11B V.S.A. §7.03",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/11B/007",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §31E-7-703",
        "url": "https://code.wvlegislature.gov/31E-7-703/",
        "read": false
      },
      "Wyoming": {
        "cite": "Wyo. Stat. §17-19-703",
        "url": "https://wyoleg.gov/statutes/compress/title17.pdf",
        "read": false
      },
      "New Jersey": {
        "cite": "N.J.S.A. §15A:5-2",
        "url": "https://servanda.ai/law/new-jersey/njsa-15a-5-2",
        "read": false
      },
      "Massachusetts": {
        "cite": "M.G.L. c. 180, §6A",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleXXII/Chapter180/Section6A",
        "read": false
      },
      "New York": {
        "cite": "§604",
        "url": "https://newyork.public.law/laws/n.y._not-for-profit_corporation_law_section_604",
        "read": false
      },
      "Pennsylvania": {
        "cite": "§5755(a)",
        "url": "https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=15&div=00.&chpt=57",
        "read": false
      },
      "Kansas": {
        "cite": "K.S.A. §17-6505(d)",
        "url": "https://www.ksrevisor.gov/statutes/chapters/ch17/017_065_0005.html",
        "read": false
      },
      "Oklahoma": {
        "cite": "18 O.S. §1062(D)",
        "url": "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
        "read": false
      },
      "Puerto Rico": {
        "cite": "Ley 129-2020 art. 57",
        "url": "https://www.lexjuris.com/lexlex/leyes2020/lexl2020129.htm",
        "read": false
      },
      "Guam": {
        "cite": "§2210",
        "url": "https://col.guamcourts.gov/sites/default/files/18gc002.pdf",
        "read": false
      },
      "Alaska": {
        "cite": "10.06.405",
        "url": "https://www.commerce.alaska.gov/web/portals/5/pub/corporationsstatutesandregulations.pdf",
        "read": false
      },
      "American Samoa": {
        "cite": "43.1302",
        "url": "https://www.americansamoa.gov/_files/ugd/4bfff9_4b45ce5134d847d4b81b5f15e5f5c4cd.pdf",
        "read": false
      },
      "Louisiana": {
        "cite": "1-703",
        "url": "https://www.legis.la.gov/legis/LawPrint.aspx?d=920251",
        "read": false
      },
      "New Mexico": {
        "cite": "53-8-13",
        "url": "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "4 CMC § 4393",
        "url": "https://policyrisk.com/states/northern-mariana-islands/statutes/4393",
        "read": false
      },
      "Rhode Island": {
        "cite": "§ 7-1.2-701",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE7/7-1.2/7-7/7-1.2-701.htm",
        "read": false
      },
      "South Dakota": {
        "cite": "47-1A-703",
        "url": "https://sdlegislature.gov/Statutes/47-1A-703",
        "read": false
      },
      "Wisconsin": {
        "cite": "180.0703(1)",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/180/vii/0703",
        "read": false
      }
    },
    "risk": "In Oregon fees can be awarded to either side.",
    "how": "agency complaint",
    "from": [
      "petition",
      "owner-powers",
      "annual-meeting-court-or-members",
      "meeting-court"
    ]
  },
  {
    "id": "c-27",
    "text": "Give notice of a special meeting yourselves when the board ignores the owners' petition. In some states the signers may call it once the board misses its deadline.",
    "kind": "around",
    "needs": [
      "state",
      "share of owners who signed",
      "date the petition was delivered"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Corp. Code §7511(c)",
        "url": "https://www.hopb.co/california-nonprofit-mutual-benefit-corporation-law",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-250",
        "url": "https://www.cga.ct.gov/current/pub/chap_602.htm",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Delaware": {
        "cite": "Del. C. §81-308",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §34-36.1-3.08",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm",
        "read": true,
        "note": "condominium only"
      },
      "Vermont": {
        "cite": "A V.S.A. §3-108",
        "url": "https://legislature.vermont.gov/statutes/section/11b/008/00008.22",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Washington": {
        "cite": "RCW 64.90.445(1)(b)(i)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=24.03A&full=true",
        "read": true,
        "note": "planned community / HOA only"
      }
    },
    "risk": "A defect in procedure lets them challenge the meeting.",
    "how": "vote",
    "from": [
      "petition",
      "special-meeting-states",
      "board-meeting-call"
    ]
  },
  {
    "id": "c-28",
    "text": "Have the owners vote to reverse a rule the board made on its own. In California a reversed rule cannot simply be readopted right away.",
    "kind": "around",
    "needs": [
      "California or Virginia",
      "date of the rule notice"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §4365",
        "url": "https://www.hopb.co/california-nonprofit-mutual-benefit-corporation-law",
        "read": true,
        "note": "petition within 30 days of the rule notice"
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1819",
        "url": "https://law.lis.virginia.gov/vacode/title13.1/chapter10/section13.1-866/",
        "read": true
      }
    },
    "how": "vote",
    "from": [
      "reverse-rule",
      "owner-powers"
    ]
  },
  {
    "id": "c-29",
    "text": "Have the owners vote down a budget or dues increase. Use it when costs jump. Where the law allows a veto, a rejected budget leaves last year's in place.",
    "kind": "around",
    "needs": [
      "state",
      "condo or planned community",
      "date the budget was sent",
      "size of the increase"
    ],
    "holds": {
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-261e",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": true,
        "note": "planned community / HOA only"
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47F-3-103(c)",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_47C.html",
        "read": true
      },
      "Washington": {
        "cite": "RCW 64.90.525",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Pennsylvania": {
        "cite": "Pa.C.S. §3302",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM",
        "read": true,
        "note": "planned community / HOA only"
      },
      "Illinois": {
        "cite": "160/1-45(c)",
        "url": "https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160",
        "read": true
      }
    },
    "how": "vote",
    "from": [
      "reject-budget",
      "set-monthly-dues",
      "special-assessment-vote",
      "special-meeting-states",
      "budget-no-quorum",
      "monthly-dues",
      "special-assessments"
    ]
  },
  {
    "id": "c-30",
    "text": "Petition for an audit when the money does not add up. With enough owners signing, the association has to have it done, at the petitioners' cost.",
    "kind": "around",
    "needs": [
      "Connecticut",
      "share of owners who will sign"
    ],
    "holds": {
      "Connecticut": {
        "cite": "Conn. Public Act 26-31",
        "url": "",
        "read": false,
        "note": "from 2026-10-01; 20 percent petition; petitioners pay; no source url on file"
      }
    },
    "risk": "The petitioners pay for the audit.",
    "how": "vote",
    "from": [
      "owner-powers"
    ]
  },
  {
    "id": "c-31",
    "text": "Challenge in court a decision the board made without a proper meeting or vote. The deadline is short and you will usually want a lawyer.",
    "kind": "above",
    "needs": [
      "state",
      "date of the decision",
      "which step was skipped"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §4955",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false,
        "note": "open meeting violations, one year"
      },
      "Texas": {
        "cite": "Tex. Prop. Code §209.014",
        "url": "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm",
        "read": false,
        "note": "owners may elect a board without waiting"
      }
    },
    "risk": "Short deadline; losing costs money.",
    "how": "self",
    "from": [
      "open-meetings",
      "unauthorized-work",
      "staff-orders",
      "rules-vote",
      "no-quorum",
      "board-action-challenge",
      "board-written-consent"
    ]
  },
  {
    "id": "c-32",
    "text": "Ask a state agency to rule when the board will not follow state law, without starting a full lawsuit. The agency can order compliance, and some refund the filing fee if you win.",
    "kind": "above",
    "needs": [
      "state",
      "which provision is broken",
      "in Nevada, whether a certified letter was sent"
    ],
    "holds": {
      "Arizona": {
        "cite": "A.R.S. §32-2199.01, §32-2199.02",
        "url": "https://www.azleg.gov/ars/32/02199-01.htm",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.760 and 116.785",
        "url": "https://nevada.public.law/statutes/nrs_116.625",
        "read": true,
        "note": "certified letter first; within one year"
      },
      "Florida": {
        "cite": "Fla. Stat. §718.501",
        "url": "https://m.flsenate.gov/Statutes/718.501",
        "read": true,
        "note": "condominium only"
      },
      "Hawaii": {
        "cite": "HRS §514B (condominium dispute programs)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false,
        "note": "condominium only"
      },
      "Puerto Rico": {
        "cite": "Ley 129-2020",
        "url": "https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf",
        "read": false,
        "note": "condominium only"
      }
    },
    "risk": "The filing fee is not returned if you lose.",
    "how": "agency complaint",
    "from": [
      "binding-order",
      "state-complaint-office"
    ]
  },
  {
    "id": "c-33",
    "text": "Remove a director by owner vote and hold the board to its deadline. Where the law sets one, a board that neither certifies nor disputes the vote in time cannot keep the director in.",
    "kind": "silence",
    "needs": [
      "state",
      "condo or planned community",
      "number of votes in favor"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.303(10)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2024/Chapter617/All",
        "read": true
      },
      "Arizona": {
        "cite": "A.R.S. §33-1813",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.31036",
        "url": "https://www.hopb.co/nevada-condominium-hotel-act-chapter-116b",
        "read": true
      },
      "California": {
        "cite": "Corp. Code §7222, §7510(e), §7511(c)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      }
    },
    "risk": "A procedural flaw can undo the removal.",
    "how": "vote",
    "from": [
      "petition",
      "special-meeting-states",
      "director-removal"
    ]
  },
  {
    "id": "c-34",
    "text": "Ask a court to appoint a receiver, after the required notice, when the board is empty or paralysed. The receiver takes over and all owners end up paying for it.",
    "kind": "above",
    "needs": [
      "Florida, Maryland or Oregon",
      "how many directors are missing"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.3053 and §718.1124",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": true
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11B-111.5 and §11-109.3",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": true
      },
      "Oregon": {
        "cite": "ORS 94.642",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": true
      }
    },
    "risk": "All owners end up paying the receiver.",
    "how": "send",
    "from": [
      "receiver-notice",
      "receiver",
      "receiver-no-quorum",
      "no-directors-left"
    ]
  },
  {
    "id": "c-35",
    "text": "Know that not signing a board's written consent form does not count as yes. Use it when you are pushed to sign; doing nothing leaves the consent uncollected.",
    "kind": "above",
    "needs": [
      "state",
      "share of consent required"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code 10A-3-2.14",
        "url": "https://www.hopb.co/alabama-nonprofit-corporation-law-title-10a-chapter-3",
        "read": false
      },
      "Alaska": {
        "cite": "AS 10.20.695",
        "url": "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995",
        "read": false
      },
      "Arizona": {
        "cite": "A.R.S. 33-1804 and 33-1248",
        "url": "https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801",
        "read": false
      },
      "Arkansas": {
        "cite": "Ark. Code 4-33-821",
        "url": "https://www.hopb.co/arkansas-nonprofit-corporation-act-of-1993-title-4-chapter-33",
        "read": false
      },
      "California": {
        "cite": "Civil Code 4910",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false
      },
      "Colorado": {
        "cite": "C.R.S. 7-128-202",
        "url": "https://www.hopb.co/colorado-revised-nonprofit-corporation-act-title-7-articles-121-137",
        "read": false
      },
      "Connecticut": {
        "cite": "C.G.S. 47-250",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. 81-308A",
        "url": "https://delcode.delaware.gov/title25/c081/sc03/",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code 29-406.21",
        "url": "https://code.dccouncil.gov/us/dc/council/code/titles/29/chapters/4/index.full.html",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. 720.303(2); Fla. Stat. 718.112(2)(c)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. 14-3-821",
        "url": "https://www.hopb.co/georgia-nonprofit-corporation-code-title-14-chapter-3",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS 414D-144",
        "url": "https://www.hopb.co/hawaii-nonprofit-corporations-act-title-23-chapter-414d",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code 30-30-613",
        "url": "https://www.hopb.co/idaho-nonprofit-corporation-act-title-30-chapter-30",
        "read": false
      },
      "Illinois": {
        "cite": "765 ILCS 160/1-40; 765 ILCS 605/18(a)(9)",
        "url": "https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code 23-17-15-2",
        "url": "https://www.hopb.co/indiana-nonprofit-corporation-act-of-1991-title-23-article-17",
        "read": false
      },
      "Iowa": {
        "cite": "Iowa Code 504.822",
        "url": "https://www.hopb.co/revised-iowa-nonprofit-corporation-act-title-xii-chapter-504",
        "read": false
      },
      "Kansas": {
        "cite": "K.S.A. 58-4612",
        "url": "https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46",
        "read": false
      },
      "Kentucky": {
        "cite": "KRS 273.375",
        "url": "https://www.hopb.co/kentucky-nonprofit-corporation-act",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. 9:1141.26; La. R.S. 12:224(E)(9)",
        "url": "https://legis.la.gov/legis/Law.aspx?d=1387301",
        "read": false
      },
      "Maine": {
        "cite": "13-B M.R.S. 707",
        "url": "https://www.hopb.co/maine-nonprofit-corporation-act-title-13b",
        "read": false
      },
      "Maryland": {
        "cite": "Md. Code, Corps. and Ass’ns 2-408(c)",
        "url": "https://www.hopb.co/maryland-non-stock-corporation-act-article-corporations-and-associations-title-5-special-types-of-corporations-subtitle-2",
        "read": false
      },
      "Michigan": {
        "cite": "MCL 450.2525",
        "url": "https://www.hopb.co/michigan-nonprofit-corporation-act-162-of-1982",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. 317A.239",
        "url": "https://www.hopb.co/minnesota-nonprofit-corporation-act-chapter-317a",
        "read": false
      },
      "Mississippi": {
        "cite": "Miss. Code 79-11-257",
        "url": "https://www.hopb.co/mississippi-nonprofit-corporation-act-title-79-chapter-11",
        "read": false
      },
      "Missouri": {
        "cite": "RSMo 355.381",
        "url": "https://www.hopb.co/missouri-nonprofit-corporation-act-title-xxiii-chapter-355",
        "read": false
      },
      "Montana": {
        "cite": "MCA 35-2-428",
        "url": "https://www.hopb.co/montana-nonprofit-corporation-act-title-35-chapter-2",
        "read": false
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. 21-1981",
        "url": "https://www.hopb.co/nebraska-nonprofit-corporation-act-chapter-21-article-19",
        "read": false
      },
      "Nevada": {
        "cite": "NRS 82.271",
        "url": "https://www.leg.state.nv.us/NRS/NRS-082.html",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA 356-B:37-c",
        "url": "https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm",
        "read": false
      },
      "New Jersey": {
        "cite": "N.J.S.A. 45:22A-46; N.J.S.A. 46:8B-13",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false
      },
      "New Mexico": {
        "cite": "NMSA 53-8-97",
        "url": "https://www.hopb.co/new-mexico-nonprofit-corporation-act-chapter-53-article-8",
        "read": false
      },
      "New York": {
        "cite": "N.Y. Not-for-Profit Corporation Law 708(b)",
        "url": "https://www.nysenate.gov/legislation/laws/NPC/708",
        "read": false
      },
      "North Carolina": {
        "cite": "N.C.G.S. 55A-8-21",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_55A.html",
        "read": false
      },
      "North Dakota": {
        "cite": "N.D.C.C. 10-33-43",
        "url": "https://ndlegis.gov/cencode/t10c33.html",
        "read": false
      },
      "Ohio": {
        "cite": "R.C. 5312.04(E); R.C. 5311.08(A)(4)(b)",
        "url": "https://codes.ohio.gov/ohio-revised-code/section-5312.04",
        "read": false
      },
      "Oklahoma": {
        "cite": "18 O.S. 1027(F)",
        "url": "https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22",
        "read": false
      },
      "Oregon": {
        "cite": "ORS 94.644; ORS 100.420",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors094.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "15 Pa.C.S. 5727(b)",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/15/15.HTM",
        "read": false
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws 7-6-104",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-104.htm",
        "read": false
      },
      "South Carolina": {
        "cite": "S.C. Code 33-31-821",
        "url": "https://www.scstatehouse.gov/Archives/CodeofLaws2024/t33c031",
        "read": false
      },
      "South Dakota": {
        "cite": "SDCL 47-23-6",
        "url": "https://sdlegislature.gov/api/Statutes/47-23.html?all=true",
        "read": false
      },
      "Tennessee": {
        "cite": "Tenn. Code 48-58-202",
        "url": "https://www.hopb.co/tennessee-nonprofit-corporation-act-title-48",
        "read": false
      },
      "Texas": {
        "cite": "Tex. Prop. Code 209.0051(h); Tex. Prop. Code 82.108(c)(2)",
        "url": "https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code 16-6a-813(2)",
        "url": "https://codes.findlaw.com/ut/title-16-corporations/ut-code-sect-16-6a-813/",
        "read": false
      },
      "Vermont": {
        "cite": "27A V.S.A. 3-108(b)(9)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code 55.1-1816; Va. Code 55.1-1949",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/",
        "read": false
      },
      "Washington": {
        "cite": "RCW 64.90.445(2)(i)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code 31E-8-821",
        "url": "https://code.wvlegislature.gov/email/31e/",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. 181.0821",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/181.pdf",
        "read": false
      },
      "Wyoming": {
        "cite": "Wyo. Stat. 17-19-821",
        "url": "https://sos.wyo.gov/Forms/WyoBiz/NPCA.pdf",
        "read": false
      },
      "Puerto Rico": {
        "cite": "General Corporations Act, Article 4.01(E)",
        "url": "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/Corporaciones%20Privadas/164-2009/164-2009.pdf",
        "read": false
      }
    },
    "how": "self",
    "from": [
      "board-written-consent"
    ]
  },
  {
    "id": "c-36",
    "text": "Object to being made to give up a pet you kept before the rule. Where the law protects existing pets, the new rule cannot force this one out.",
    "kind": "silence",
    "needs": [
      "state",
      "when the pet arrived",
      "when the rule was adopted"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §4715(c)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Nevada": {
        "cite": "NRS 116.318(3)",
        "url": "https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116",
        "read": true
      },
      "Hawaii": {
        "cite": "HRS §514B-156(b)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": true,
        "note": "condominium only"
      },
      "Oregon": {
        "cite": "ORS 100.410(5)(b)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": true,
        "note": "condominium only; amendment needs 75 percent"
      }
    },
    "how": "send",
    "from": [
      "pet-rule",
      "home-rules",
      "existing-pets"
    ]
  },
  {
    "id": "c-37",
    "text": "Raise the waiver rule when a pet has been kept openly for months and only now do they object. If nobody went to court in time, the no-pet clause is treated as given up.",
    "kind": "silence",
    "needs": [
      "New York City, three or more homes",
      "when the pet was first kept openly"
    ],
    "holds": {
      "New York": {
        "cite": "N.Y.C. Admin. Code §27-2009.1(b)",
        "url": "https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-60176",
        "read": true,
        "note": "New York City only, three or more homes; courts split on condominiums"
      }
    },
    "risk": "If you lose, the pet has to go.",
    "how": "send",
    "from": [
      "pet-rule",
      "home-rules"
    ]
  },
  {
    "id": "c-38",
    "text": "File a federal fair housing complaint with HUD when you are refused or targeted because of disability, family status or another protected trait. It is free and has a one-year limit.",
    "kind": "above",
    "needs": [
      "what happened",
      "date it happened"
    ],
    "holds": "anywhere",
    "risk": "May create hostility.",
    "how": "fill_form",
    "from": [
      "rental-request",
      "pet-rule",
      "fair-housing-private-suit"
    ]
  },
  {
    "id": "c-39",
    "text": "Argue that a new rental ban does not bind someone who already owned before it passed. The protection usually ends when the home is sold.",
    "kind": "silence",
    "needs": [
      "California or Florida",
      "date you bought",
      "date the amendment passed"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §4740 and §4741",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true
      },
      "Florida": {
        "cite": "Fla. Stat. §720.306(1)(h)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": true,
        "note": "planned community only; amendments after 2021-07-01"
      }
    },
    "risk": "The protection ends on resale.",
    "how": "send",
    "from": [
      "rental-request",
      "rental-old-ban",
      "rental-amendment"
    ]
  },
  {
    "id": "c-40",
    "text": "Ask the city or county to check whether a rented home has the required permit. The office can act against an unlicensed rental; nothing happens automatically.",
    "kind": "above",
    "needs": [
      "city or county",
      "address",
      "what suggests it is rented"
    ],
    "holds": "anywhere",
    "risk": "Can strain relations with neighbors.",
    "how": "agency complaint",
    "from": [
      "rental-license"
    ]
  },
  {
    "id": "c-41",
    "text": "Question a rental fee or deposit the association charges. Use it when it looks too high or unauthorised; where the law limits it, the excess cannot be collected.",
    "kind": "silence",
    "needs": [
      "state",
      "which fee and how much"
    ],
    "holds": {
      "Arizona": {
        "cite": "A.R.S. §33-1260.01",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": false
      },
      "California": {
        "cite": "California Civil Code §5600(b)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-261b(f)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "Del. C. §81-320(d)",
        "url": "https://delcode.delaware.gov/title25/c081/sc02/",
        "read": false
      },
      "Florida": {
        "cite": "Florida Statutes §718.112(2)(k)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §514B-105(b)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false
      },
      "Idaho": {
        "cite": "Idaho Code §55-3211",
        "url": "https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. 9:1141.37(E)",
        "url": "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141",
        "read": false
      },
      "Nevada": {
        "cite": "NRS 116.335(1)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §57-8-10.1",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.xml",
        "read": false
      },
      "Vermont": {
        "cite": "A V.S.A. §3-120(f)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/002",
        "read": false
      },
      "Virginia": {
        "cite": "Virginia Code §55.1-1973",
        "url": "https://law.lis.virginia.gov/vacode/title55.1/chapter18/section55.1-1819/",
        "read": false
      },
      "Washington": {
        "cite": "RCW 64.90.510",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "rental-request",
      "rental-deposit",
      "rental-amendment"
    ]
  },
  {
    "id": "c-42",
    "text": "Push back when the association fines a tenant without the steps the law requires. Use it if you rent and the fine came straight to you.",
    "kind": "silence",
    "needs": [
      "state",
      "you are the tenant"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-20-11(b)(2)",
        "url": "https://www.hopb.co/alabama-alabama-homeowners-association-act-chapter-20",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-244(d)(2)",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-302(c)(2)",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false
      },
      "Florida": {
        "cite": "Florida Statutes §720.305(2)(b)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §514B-104(b)(2)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false,
        "note": "condominium only"
      },
      "Maryland": {
        "cite": "Maryland Real Property §11B-111.10(b)",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": false
      },
      "Nevada": {
        "cite": "NRS 116.31031(4)(b)",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": false
      },
      "New Mexico": {
        "cite": "NMSA §47-16-18(F)",
        "url": "https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Vermont": {
        "cite": "27A V.S.A. §3-102(d)(2)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Washington": {
        "cite": "RCW 64.90.405(5)(b)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §703.24(4)",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/703/22",
        "read": false,
        "note": "condominium only"
      }
    },
    "how": "send",
    "from": [
      "violation-response",
      "renter-law",
      "renter-fine-notice"
    ]
  },
  {
    "id": "c-43",
    "text": "Press for a common area repair with a written deadline, a city inspector, your own insurer and a letter signed by neighbors. Some states also set how fast the board must start work.",
    "kind": "around",
    "needs": [
      "state",
      "date the leak or outage started",
      "date reported"
    ],
    "holds": {
      "Alabama": {
        "cite": "35-8A-307",
        "url": "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a",
        "read": false
      },
      "Alaska": {
        "cite": "34.08.380",
        "url": "https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08",
        "read": false
      },
      "Arizona": {
        "cite": "33-1247",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": false
      },
      "California": {
        "cite": "Cal. Civ. Code §4775",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true,
        "note": "14 days for utility interruptions"
      },
      "Colorado": {
        "cite": "38-33.3-307",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Connecticut": {
        "cite": "47-249",
        "url": "https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828",
        "read": false
      },
      "Delaware": {
        "cite": "§ 81-307",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false
      },
      "District of Columbia": {
        "cite": "42–1903.07",
        "url": "https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19",
        "read": false
      },
      "Florida": {
        "cite": "718.111(4)",
        "url": "https://www.hopb.co/florida-condominium-act-chapter-718",
        "read": false
      },
      "Georgia": {
        "cite": "44-3-105",
        "url": "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3",
        "read": false
      },
      "Guam": {
        "cite": "45110",
        "url": "https://col.guamcourts.gov/sites/default/files/21gc045.pdf",
        "read": false
      },
      "Hawaii": {
        "cite": "514B-137",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false
      },
      "Kentucky": {
        "cite": "381.870",
        "url": "https://www.hopb.co/kentucky-horizontal-property-law",
        "read": false
      },
      "Louisiana": {
        "cite": "9:1121.104",
        "url": "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141",
        "read": false
      },
      "Maine": {
        "cite": "§ 1603-107",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false
      },
      "Maryland": {
        "cite": "§ 11-108.1",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": false
      },
      "Michigan": {
        "cite": "559.146",
        "url": "https://www.hopb.co/michigan-condominium-act-59-of-1978",
        "read": false
      },
      "Minnesota": {
        "cite": "515B.3-107",
        "url": "https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b",
        "read": false
      },
      "Missouri": {
        "cite": "448.3-107",
        "url": "https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448",
        "read": false
      },
      "Nebraska": {
        "cite": "§ 76-865",
        "url": "https://www.hopb.co/nebraska-condominium-act-chapter-76",
        "read": false
      },
      "Nevada": {
        "cite": "116B.515",
        "url": "https://www.hopb.co/nevada-condominium-hotel-act-chapter-116b",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA 356-B:41",
        "url": "https://www.hopb.co/new-hampshire-condominium-act-title-xxxi-chapter-356b",
        "read": false
      },
      "New Jersey": {
        "cite": "46:8B-14",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false
      },
      "New Mexico": {
        "cite": "§ 47-7C-7",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false
      },
      "New York": {
        "cite": "339-LL",
        "url": "https://newyork.public.law/laws/n.y._real_property_law_section_339-ll",
        "read": false
      },
      "North Carolina": {
        "cite": "47C-3-107",
        "url": "https://www.hopb.co/north-carolina-hoa-laws-condominium-act-chapter-47c",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "3-107",
        "url": "https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf",
        "read": false
      },
      "Ohio": {
        "cite": "5311.14",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5311",
        "read": false
      },
      "Oklahoma": {
        "cite": "60-527",
        "url": "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
        "read": false
      },
      "Oregon": {
        "cite": "100.175",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "5307",
        "url": "https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf",
        "read": false
      },
      "Rhode Island": {
        "cite": "34-36-31",
        "url": "https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf",
        "read": false
      },
      "Tennessee": {
        "cite": "§ 66-27-407",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false
      },
      "Texas": {
        "cite": "81.204",
        "url": "https://tcss.legis.texas.gov/resources/PR/htm/PR.81.htm",
        "read": false
      },
      "Utah": {
        "cite": "57-8a-224",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf",
        "read": false
      },
      "Vermont": {
        "cite": "3-107",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Virginia": {
        "cite": "55.1-1955",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/",
        "read": false
      },
      "Washington": {
        "cite": "64.34.328(1)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "36B-3-107",
        "url": "https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b",
        "read": false
      },
      "Wisconsin": {
        "cite": "703.18(2)(a)",
        "url": "https://docs.legis.wisconsin.gov/document/statutes/1997/703.pdf",
        "read": false
      },
      "Puerto Rico": {
        "cite": "Ley 129-2020",
        "url": "https://www.lexjuris.com/lexlex/leyes2020/lexl2020129.htm",
        "read": true,
        "note": "condominium emergency works"
      }
    },
    "risk": "An insurance claim can affect renewal.",
    "how": "send",
    "from": [
      "repair",
      "two-home-repair",
      "emergency-repair",
      "maintenance-duty",
      "utility-restore",
      "insured-loss-repair"
    ]
  },
  {
    "id": "c-44",
    "text": "Ask the association to use its right of entry when water comes from a neighbor's unit and they will not open, and ask for that neighbor's insurance claim.",
    "kind": "above",
    "needs": [
      "state",
      "condo",
      "whether it is urgent"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-8A-307",
        "url": "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a",
        "read": false
      },
      "Alaska": {
        "cite": "AS §34.08.380",
        "url": "https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08",
        "read": false
      },
      "Arizona": {
        "cite": "A.R.S. §33-1247",
        "url": "https://www.hopb.co/arizona-condominium-act-33-1201",
        "read": false
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-307",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-249",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-307",
        "url": "https://delcode.delaware.gov/title25/c081/sc03/",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §42-1903.07(a)",
        "url": "https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. §718.111(5)(a)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2024/718.111",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-105",
        "url": "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3",
        "read": false
      },
      "Guam": {
        "cite": "21 GCA §45106(f)",
        "url": "https://col.guamcourts.gov/sites/default/files/21gc045.pdf",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §514B-137",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false
      },
      "Illinois": {
        "cite": "765 ILCS 605/18.4(j)",
        "url": "https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605",
        "read": false
      },
      "Indiana": {
        "cite": "Ind. Code §32-25-4-3(h)",
        "url": "https://iga.in.gov/ic/2026/Title_32/Article_25.pdf",
        "read": false
      },
      "Kansas": {
        "cite": "K.S.A. §58-3106(f)",
        "url": "https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31",
        "read": false
      },
      "Kentucky": {
        "cite": "KRS §381.9175(1)",
        "url": "https://communityassociations.law/kentucky-condominium-act/",
        "read": false
      },
      "Maine": {
        "cite": "33 M.R.S. §1603-107",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false
      },
      "Maryland": {
        "cite": "Md. Code, Real Prop. §11-125(e)",
        "url": "https://www.hopb.co/maryland-condominium-act-title-11",
        "read": false
      },
      "Massachusetts": {
        "cite": "G.L. c. 183A §4(2)",
        "url": "https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a",
        "read": false
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-107(c)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-107",
        "read": false
      },
      "Missouri": {
        "cite": "RSMo §448.3-107",
        "url": "https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448",
        "read": false
      },
      "Montana": {
        "cite": "MCA §70-23-504(2)",
        "url": "https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23",
        "read": false
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §76-865",
        "url": "https://nebraskalegislature.gov/laws/laws-index/chap76-full.html",
        "read": false
      },
      "Nevada": {
        "cite": "NRS §116.3107",
        "url": "https://www.leg.state.nv.us/NRS/NRS-116.html",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA §356-B:41",
        "url": "https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm",
        "read": false
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-15(b)",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false
      },
      "New Mexico": {
        "cite": "NMSA §47-7C-7",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false
      },
      "New York": {
        "cite": "Real Property Law §339-i(5)",
        "url": "https://newyork.public.law/laws/n.y._real_property_law_section_339-i",
        "read": false
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47C-3-107",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_47C.pdf",
        "read": false
      },
      "Northern Mariana Islands": {
        "cite": "the condominium act, Public Law 3-86, §3-107",
        "url": "https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf",
        "read": false
      },
      "Oklahoma": {
        "cite": "60 O.S. §527",
        "url": "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
        "read": false
      },
      "Oregon": {
        "cite": "ORS §100.540(4)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false
      },
      "Pennsylvania": {
        "cite": "68 Pa.C.S. §3307(a)",
        "url": "https://www.palegis.us/statutes/consolidated/view-statute&txtType=PDF&ttl=68&div=00.&chpt=033",
        "read": false
      },
      "Rhode Island": {
        "cite": "R.I. Gen. Laws §34-36.1-3.07(a)",
        "url": "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.07.htm",
        "read": false
      },
      "South Carolina": {
        "cite": "S.C. Code §27-31-280",
        "url": "https://www.scstatehouse.gov/code/t27c031",
        "read": false
      },
      "Tennessee": {
        "cite": "Tenn. Code §66-27-407",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false
      },
      "Texas": {
        "cite": "Tex. Prop. Code §82.107(a)",
        "url": "https://texas.public.law/statutes/tex._prop._code_section_82.107",
        "read": false
      },
      "U.S. Virgin Islands": {
        "cite": "28 V.I.C. §905(f)",
        "url": "https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/905/",
        "read": false
      },
      "Utah": {
        "cite": "Utah Code §57-8-7(8)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf",
        "read": false
      },
      "Vermont": {
        "cite": "27A V.S.A. §3-107",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1955",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/article3/",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.90.440 (RCW §64.34.328 for an older condominium)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      },
      "West Virginia": {
        "cite": "W. Va. Code §36B-3-107",
        "url": "https://code.wvlegislature.gov/email/36B-3/",
        "read": false
      },
      "Wisconsin": {
        "cite": "Wis. Stat. §703.32(4)",
        "url": "https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "repair",
      "unit-access",
      "neighbor-leak",
      "unit-access-damage"
    ]
  },
  {
    "id": "c-45",
    "text": "Enforce the community rules against a neighbor yourself when the association will not. The winner may recover fees, so losing can be costly.",
    "kind": "around",
    "needs": [
      "state",
      "how long the violation has gone on",
      "whether the association was told in writing"
    ],
    "holds": {
      "Alabama": {
        "cite": "Ala. Code §35-8A-414",
        "url": "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a",
        "read": false,
        "note": "condominium only"
      },
      "Alaska": {
        "cite": "Alaska Stat. §34.08.670",
        "url": "https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08",
        "read": false
      },
      "California": {
        "cite": "California Civil Code §5975(a)",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-278(a)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-417(a)",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false
      },
      "District of Columbia": {
        "cite": "D.C. Code §42-1902.09(a)",
        "url": "https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19",
        "read": false,
        "note": "condominium only"
      },
      "Florida": {
        "cite": "Fla. Stat. §718.303(1)",
        "url": "https://flsenate.gov/Laws/Statutes/2026/Chapter718/All",
        "read": false
      },
      "Georgia": {
        "cite": "O.C.G.A. §44-3-76",
        "url": "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3",
        "read": false
      },
      "Guam": {
        "cite": "21 G.C.A. §45107",
        "url": "https://col.guamcourts.gov/sites/default/files/21gc045.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Hawaii": {
        "cite": "H.R.S. §514B-112",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false,
        "note": "condominium only"
      },
      "Indiana": {
        "cite": "Ind. Code §32-25-9-1(b)",
        "url": "https://iga.in.gov/ic/2026/Title_32/Article_25.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Kansas": {
        "cite": "K.S.A. §58-3107",
        "url": "https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31",
        "read": false,
        "note": "condominium only"
      },
      "Louisiana": {
        "cite": "La. R.S. §9:1124.115",
        "url": "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141",
        "read": false,
        "note": "condominium only"
      },
      "Maine": {
        "cite": "33 M.R.S. §1604-116",
        "url": "https://www.hopb.co/maine-condominium-act-title-33-chapter-31",
        "read": false,
        "note": "condominium only"
      },
      "Michigan": {
        "cite": "MCL §559.215(1)",
        "url": "https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.4-116(a)",
        "url": "https://www.revisor.mn.gov/statutes/2025/cite/515B/full",
        "read": false
      },
      "Mississippi": {
        "cite": "Miss. Code §89-9-17",
        "url": "https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9",
        "read": false,
        "note": "condominium only"
      },
      "Missouri": {
        "cite": "Mo. Rev. Stat. §448.4-117",
        "url": "https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448",
        "read": false,
        "note": "condominium only"
      },
      "Montana": {
        "cite": "MCA §70-23-506",
        "url": "https://mca.legmt.gov/bills/mca/title_0700/chapter_0230/part_0050/section_0060/0700-0230-0050-0060.html",
        "read": false,
        "note": "condominium only"
      },
      "Nebraska": {
        "cite": "Neb. Rev. Stat. §76-891.01",
        "url": "https://nebraskalegislature.gov/laws/laws-index/chap76-full.html",
        "read": false,
        "note": "condominium only"
      },
      "Nevada": {
        "cite": "NRS §116.4117(2)",
        "url": "https://www.leg.state.nv.us/nrs/nrs-116.html",
        "read": false
      },
      "New Hampshire": {
        "cite": "RSA §356-B:15",
        "url": "https://graniterecord.org/laws/356-b",
        "read": false,
        "note": "condominium only"
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-16(b)",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false,
        "note": "condominium only"
      },
      "New Mexico": {
        "cite": "NMSA §47-7D-17",
        "url": "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d",
        "read": false,
        "note": "condominium only"
      },
      "New York": {
        "cite": "Real Property Law §339-j",
        "url": "https://newyork.public.law/laws/n.y._real_property_law_section_339-j",
        "read": false,
        "note": "condominium only"
      },
      "North Carolina": {
        "cite": "N.C.G.S. §47C-4-117",
        "url": "https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_47C.pdf",
        "read": false,
        "note": "condominium only"
      },
      "North Dakota": {
        "cite": "N.D.C.C. §47-04.1-08",
        "url": "https://ndlegis.gov/cencode/t47c04-1.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Ohio": {
        "cite": "Ohio Rev. Code §5311.19(A)",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5311",
        "read": false
      },
      "Oklahoma": {
        "cite": "60 O.S. §508",
        "url": "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
        "read": false,
        "note": "condominium only"
      },
      "Oregon": {
        "cite": "ORS §100.545",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false,
        "note": "condominium only"
      },
      "Pennsylvania": {
        "cite": "68 Pa.C.S. §3412",
        "url": "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.034..HTM",
        "read": false
      },
      "South Carolina": {
        "cite": "S.C. Code §27-31-170",
        "url": "https://www.scstatehouse.gov/code/t27c031",
        "read": false,
        "note": "condominium only"
      },
      "Tennessee": {
        "cite": "Tenn. Code §66-27-211",
        "url": "https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5",
        "read": false,
        "note": "condominium only"
      },
      "Utah": {
        "cite": "Utah Code §57-8-8",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Vermont": {
        "cite": "27A V.S.A. §4-117(a)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/004",
        "read": false
      },
      "Virginia": {
        "cite": "Va. Code §55.1-1915",
        "url": "https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.34.455",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true",
        "read": false,
        "note": "condominium only"
      },
      "West Virginia": {
        "cite": "W. Va. Code §36B-4-117",
        "url": "https://code.wvlegislature.gov/36B-4-117/",
        "read": false
      }
    },
    "risk": "Losing can mean paying the other side's fees.",
    "how": "self",
    "from": [
      "neighbor-rules",
      "owner-enforces"
    ]
  },
  {
    "id": "c-46",
    "text": "Rely on the law that limits which vendors or products the association may force on you. The restriction cannot be enforced where the law applies.",
    "kind": "silence",
    "needs": [
      "state",
      "which vendor or product is forced"
    ],
    "holds": {
      "California": {
        "cite": "Cal. Civ. Code §4350",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": false
      },
      "Connecticut": {
        "cite": "Conn. Gen. Stat. §47-261b(f)",
        "url": "https://www.cga.ct.gov/current/pub/chap_828.htm",
        "read": false
      },
      "Delaware": {
        "cite": "25 Del. C. §81-320(d)",
        "url": "https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81",
        "read": false
      },
      "Hawaii": {
        "cite": "HRS §514B-105(b)",
        "url": "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b",
        "read": false,
        "note": "condominium only"
      },
      "Kansas": {
        "cite": "K.S.A. §58-4617(f)",
        "url": "https://www.kslegislature.gov/b2025_26/laws/058_000_0000_chapter/058_046_0000_article/058_046_0017_section/058_046_0017_k/",
        "read": false
      },
      "Louisiana": {
        "cite": "La. R.S. §9:1141.37(E)",
        "url": "https://www.hopb.co/louisiana-homeowners-association-act-title-9-section-1141",
        "read": false,
        "note": "planned community / HOA only"
      },
      "Minnesota": {
        "cite": "Minn. Stat. §515B.3-102(a)(1)",
        "url": "https://www.revisor.mn.gov/statutes/cite/515B.3-102",
        "read": false
      },
      "Ohio": {
        "cite": "Ohio Revised Code §5311.081(B)(5)",
        "url": "https://codes.ohio.gov/ohio-revised-code/section-5311.081",
        "read": false,
        "note": "condominium only"
      },
      "Vermont": {
        "cite": "27A V.S.A. §3-120(f)",
        "url": "https://legislature.vermont.gov/statutes/fullchapter/27A/003",
        "read": false
      },
      "Washington": {
        "cite": "RCW §64.90.510(10)",
        "url": "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true",
        "read": false
      }
    },
    "how": "send",
    "from": [
      "home-choice"
    ]
  },
  {
    "id": "c-47",
    "text": "Object when the association cuts off a pool key, parking or another shared area. Some states limit that power or require a process first.",
    "kind": "above",
    "needs": [
      "state",
      "why it was cut off: unpaid dues or a violation"
    ],
    "holds": {
      "Arkansas": {
        "cite": "Arkansas Code §18-13-114(b)",
        "url": "https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13",
        "read": false,
        "note": "condominium only"
      },
      "Colorado": {
        "cite": "C.R.S. §38-33.3-302.5(1)",
        "url": "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3",
        "read": false
      },
      "Florida": {
        "cite": "Fla. Stat. §720.304(1)",
        "url": "https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All",
        "read": false
      },
      "Indiana": {
        "cite": "Indiana Code §32-25-4-3(f)",
        "url": "https://iga.in.gov/ic/2026/Title_32/Article_25.pdf",
        "read": false,
        "note": "condominium only"
      },
      "Kansas": {
        "cite": "K.S.A. §58-3106(d)",
        "url": "https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31",
        "read": false,
        "note": "condominium only"
      },
      "Massachusetts": {
        "cite": "Massachusetts General Laws chapter 183A, §5(d)",
        "url": "https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a",
        "read": false,
        "note": "condominium only"
      },
      "Montana": {
        "cite": "Montana Code §70-23-503",
        "url": "https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23",
        "read": false,
        "note": "condominium only"
      },
      "New Jersey": {
        "cite": "N.J.S.A. §46:8B-6",
        "url": "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b",
        "read": false,
        "note": "condominium only"
      },
      "New York": {
        "cite": "New York Real Property Law §339-i(4)",
        "url": "https://newyork.public.law/laws/n.y._real_property_law_article_9-b",
        "read": false,
        "note": "condominium only"
      },
      "Ohio": {
        "cite": "Ohio Revised Code §5311.04(F)",
        "url": "https://codes.ohio.gov/ohio-revised-code/chapter-5311",
        "read": false,
        "note": "condominium only"
      },
      "Oklahoma": {
        "cite": "Oklahoma Statutes title 60, §507",
        "url": "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530",
        "read": false,
        "note": "condominium only"
      },
      "Oregon": {
        "cite": "ORS §100.540(1)",
        "url": "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html",
        "read": false,
        "note": "condominium only"
      },
      "South Carolina": {
        "cite": "South Carolina Code §27-31-80",
        "url": "https://www.scstatehouse.gov/code/t27c031",
        "read": false,
        "note": "condominium only"
      },
      "U.S. Virgin Islands": {
        "cite": "28 V.I.C. §905(d)",
        "url": "https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/905/",
        "read": false,
        "note": "condominium only"
      },
      "Utah": {
        "cite": "Utah Code §57-8-7(5)",
        "url": "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf",
        "read": false,
        "note": "condominium only"
      }
    },
    "risk": "If you owe money the association may be entitled to suspend use.",
    "how": "send",
    "from": [
      "pool-keys",
      "parking-space",
      "common-use",
      "common-area-use",
      "suspend-amenities"
    ]
  },
  {
    "id": "c-48",
    "text": "Report a water, sewage or building hazard straight to the agency that can inspect and order a fix. Your report may become a public record with your name on it.",
    "kind": "above",
    "needs": [
      "state",
      "what the hazard is",
      "where"
    ],
    "holds": "anywhere",
    "risk": "The report may be public with your name; no anti-retaliation law has been read.",
    "how": "agency complaint",
    "from": [
      "report-hazard",
      "hazard-water-sewage-offices",
      "water-sewer-operators"
    ]
  },
  {
    "id": "c-49",
    "text": "Put a dangerous tree or similar risk in writing to whoever is responsible, so they cannot later say they did not know. Nothing is penalised automatically.",
    "kind": "above",
    "needs": [
      "what the danger is",
      "date of notice"
    ],
    "holds": "anywhere",
    "how": "send",
    "from": [
      "tree-hazard"
    ]
  },
  {
    "id": "c-50",
    "text": "Demand the resale certificate in writing and record the date. Use it when a sale is waiting on the association. In some states a late certificate cannot be charged for.",
    "kind": "silence",
    "needs": [
      "state",
      "date requested",
      "whether it arrived"
    ],
    "holds": {
      "Florida": {
        "cite": "Fla. Stat. §720.30851 and §718.116(8)",
        "url": "https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0720/Sections/0720.30851.html",
        "read": true,
        "note": "10 business days"
      },
      "California": {
        "cite": "Cal. Civ. Code §4530",
        "url": "https://www.hopb.co/california-davis-stirling-common-interest-development-act",
        "read": true,
        "note": "10 days"
      },
      "Texas": {
        "cite": "Tex. Prop. Code §207.003(a)",
        "url": "https://texas.public.law/statutes/tex._prop._code_section_207.005",
        "read": true,
        "note": "planned community only"
      },
      "Illinois": {
        "cite": "765 ILCS 605/22.1(b)",
        "url": "https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160",
        "read": true,
        "note": "condominium only"
      }
    },
    "how": "send",
    "from": [
      "resale-docs",
      "resale-certificate"
    ]
  },
  {
    "id": "c-51",
    "text": "Go to the licensing board, the contractor's bond or small claims when a contractor took the money and did not do the work.",
    "kind": "above",
    "needs": [
      "state",
      "date paid",
      "license number"
    ],
    "holds": "anywhere",
    "how": "agency complaint",
    "from": [
      "vendor-refund",
      "violation-rules",
      "claim-help-license"
    ]
  },
  {
    "id": "c-52",
    "text": "Claim on the title insurer or closing agent's coverage when a second association's dues appear after closing. The insurer may pay or deny.",
    "kind": "around",
    "needs": [
      "closing date",
      "title policy"
    ],
    "holds": "anywhere",
    "how": "send",
    "from": [
      "second-hoa-fee"
    ]
  }
] satisfies Lever[];
