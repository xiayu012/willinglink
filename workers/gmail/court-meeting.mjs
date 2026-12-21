// 开不了会 → 法院下令开会（非营利公司法 §7.03 系列）。2026-12-19 逐州读原文，来源网址见 law-sweeps.mjs；费用条款只在读到原句的州写。
// 只适用于注册成非营利公司的协会；NY、PA 是会员自己召集，写在 court-step.mjs。

const RULES = [
  ['Arkansas', 'Ark. Code §4-33-703', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Colorado', 'C.R.S. §7-127-103', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['Connecticut', 'Conn. Gen. Stat. §33-1063', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['District of Columbia', 'D.C. Code §29-405.03', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['Georgia', 'O.C.G.A. §14-3-703', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Hawaii', 'Haw. Rev. Stat. §414D-103', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Idaho', 'Idaho Code §30-30-503', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Indiana', 'Ind. Code §23-17-10-3', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 60 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['Iowa', 'Iowa Code §504.703', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Mississippi', 'Miss. Code §79-11-201', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['Montana', 'Mont. Code, Title 35, Chapter 2 (nonprofit meetings)', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Nebraska', 'Neb. Rev. Stat. §21-1953', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['North Dakota', 'N.D.C.C. §10-33-67', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Tennessee', 'Tenn. Code §48-57-103', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within one month.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['Vermont', '11B V.S.A. §7.03', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within the time the statute allows.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
  ['West Virginia', 'W. Va. Code §31E-7-703', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum.'],
  ['Wyoming', 'Wyo. Stat. §17-19-703', 'No annual meeting within 15 months after the last one, or a required regular meeting is 40 days late, or a valid member demand for a special meeting gets no notice within 30 days.', 'The court can set the time and place, fix the quorum or count whoever is represented as a quorum. It can also order the association to pay the applying member\'s costs, including reasonable attorney fees.'],
];
// 2026-12-21 一键流程（meeting_court）读到原句后补的州；触发条件只写原句里有的期限。
for (const [state, cite, trigger, consequence] of [
  ['Washington', 'RCW 24.03A.400', 'No annual meeting within eighteen months after the last annual meeting.', 'The court can decide who may vote at the meeting, appoint a person to hold it, and order that notice be given (RCW 24.03A.964).'],
  ['Michigan', 'MCL 450.2402', 'The annual meeting is not held for 90 days after the date set for it, or, if no date is set, for 15 months after the corporation was formed or after its last annual meeting.', 'The court can order the corporation to hold the meeting or the election, or both.'],
  ['New Mexico', 'NMSA §53-8-13', 'No annual meeting within any thirteen-month period.', 'The court can order the meeting to be held.'],
  ['North Carolina', 'N.C. Gen. Stat. §55A-7-03', 'No annual meeting within 15 months after the last annual meeting, or a member who signed a valid demand for a special meeting finds it was not held as required.', 'The superior court may summarily order the meeting, after notice to the corporation and any further notice and opportunity to be heard the court thinks appropriate.'],
  ['Missouri', 'Mo. Rev. Stat. §355.241', 'More than six months have passed since the fiscal year ended, or fifteen months since the last annual meeting, without a membership meeting.', 'A member can ask the circuit court to order one. Missing the meeting does not affect the validity of corporate action already taken.'],
  ['Texas', 'Tex. Bus. Orgs. Code §22.154', 'A required annual meeting is not called before the 61st day after a member demands it.', 'The member can compel the meeting by legal action against the board, and the ordinary and equity writs of the courts are available.'],
]) RULES.push([state, cite, trigger, consequence]);

// 2026-12-21 云端重跑 meeting_court 后逐句读原文补的州（来源网址在 law-sweeps.mjs）。
// 没收：AK、LA、RI、SD、北马里亚纳的同类条文只在营利公司法里（"shareholder"）；特拉华走非股份公司专条，和堪萨斯、俄克拉何马放在一起；PA 已在 court-step.mjs 走会员自行召集。
for (const [state, cite, trigger, consequence] of [
  ['Arizona', 'A.R.S. §10-3703', 'No annual meeting within fifteen months after the last one, or a required regular meeting is forty days late, or a valid member demand for a special meeting gets no notice within thirty days.', 'The court can summarily order the meeting, set its time, place and notice, and order the corporation to pay the member\'s costs, including reasonable attorney fees.'],
  ['Minnesota', 'Minn. Stat. §317A.434', 'No meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, or a valid member demand for a special meeting gets no notice within 30 days.', 'On application of 50 voting members or ten percent of them (whichever is less), the district court can order the meeting and set its time, place, notice and quorum.'],
  ['Oregon', 'ORS 65.207', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last annual meeting.', 'Any member entitled to take part can ask the circuit court to summarily order the meeting.'],
  ['Utah', 'Utah Code §16-6a-703', 'A required annual meeting was not held within 15 months after the last one, or a valid call or demand for a special meeting gets no notice within 30 days.', 'The court can summarily order the meeting and set its time, place, notice and quorum.'],
  ['Illinois', '805 ILCS 105/107.05', 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, and no notice of meeting within 60 days after a written request to the president.', 'Any voting member can ask the circuit court for an order that the meeting be held at a set time and place.'],
  ['Guam', '18 GCA §2210', 'No one is authorized to call a meeting, or the officer who is refuses or neglects to call it.', 'The Superior Court can order a member to call the meeting with proper notice, and can name who presides.'],
  ['Massachusetts', 'M.G.L. c. 180, §6A', 'Members holding at least ten percent of the smallest quorum applied in writing for a special meeting and no officer is able and willing to call it.', 'The Supreme Judicial or Superior Court can authorize those members to call the meeting themselves.'],
  ['Virginia', 'Va. Code §55.1-1952(C)', 'A condominium has held no annual meeting because there was no quorum, after good-faith attempts in three successive years.', 'Any voting unit owner can ask the circuit court to order an annual meeting to elect the board; the court can set the quorum.'],
]) RULES.push([state, cite, trigger, consequence]);

// New Jersey 单独一条：期限写法不同（N.J.S.A. 15A:5-2）。
RULES.push(['New Jersey', 'N.J.S.A. §15A:5-2', 'No meeting within 30 days after the date set for it, or, if no date is set, within 13 months after the last annual meeting (25 months where meetings are every two years).', 'The Superior Court can set the time and place, and the members present in person or by proxy are a quorum, whatever the bylaws say.']);

// 堪萨斯、俄克拉何马没有单独的非营利法，一般公司法里有非股份公司专条（2026-12-20 原文）；特拉华同理（2026-12-21 原文）。
for (const [state, cite] of [['Kansas', 'K.S.A. §17-6505(d)'], ['Oklahoma', '18 O.S. §1062(D)'], ['Delaware', '8 Del. C. §215(d)']]) {
  RULES.push([state, cite, 'The election of the governing body of a nonstock corporation was not held within the time the bylaws set.', 'At a court-ordered election, the members present in person or by proxy are a quorum, whatever the governing documents say.']);
}

export const NONPROFIT_MEETING = Object.fromEntries(RULES.map(([state, cite, trigger, consequence]) => [state, {
  cite,
  scope: 'For HOAs set up as nonprofit corporations, as most are.',
  mechanism: {
    trigger,
    action: 'Hold the meeting.',
    deadline: 'If it does not, a member can ask the court to order it.',
    enforcement: 'A member entitled to take part can ask the court to order the meeting.',
    consequence,
  },
  asks: [
    { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue meeting of the members', cite },
    { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
  ],
}]));
