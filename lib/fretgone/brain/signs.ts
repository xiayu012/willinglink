// 认处境的问话（2026-12-24 电脑串派活，jimmy 19:28：判断模型别只用在一个小点）。给判断模型读的字，新增或改动先问 jimmy。
// 这里只写“处境是否成立”；州、公寓还是独栋、租客还是业主、闸门这些确定信息，仍由调用处的代码判。
// 还没接进网站 AI：先过 scripts/signs-exam.ts 的新老对照。

export const SIGNS = {
  repair_now: "Water, sewage, gas, or a loss of heat, water or power is harming this person's home right now, at this moment.",
  remove_or_sign: "This person wants to remove or recall board members, or wants a group of owners to sign something together.",
  sign_link: "In their latest message this person asks for a link or page where others can sign.",
  sued: "The person writing this has already been sued and has to answer in court. It must be the writer themselves, not another owner they mention or someone in a news story.",
  wants_suit: "This person wants to sue the association, and has not been sued themselves.",
  got_offer: "The other side has formally offered or demanded pre-suit mediation or dispute resolution.",
  chase_dues: "This person serves on the board and an owner has not paid dues.",
  no_meeting: "The board has gone past the time for a required annual meeting or election without holding it.",
  hazard: "There is a health, fire, building-safety or mold problem and the association already knows and is not fixing it.",
  many_unpaid: "Several homes in this person's association are not paying their dues or assessments, and this person is not the one who is behind.",
  revive: "This person, or owners on their side, is trying to revive an association that has lapsed, been dissolved, or stopped operating.",
  no_reply: "This person themselves wrote to or asked the association for something and has had no reply. The association ignoring a problem this person did not ask about does not count.",
  low_pressure: "The water pressure in this person's own home has dropped or become very weak, and the association is involved.",
  work_next_door: "Something in this person's home needs repair, but the work can only be done from inside a neighbor's unit.",
  renter_between: "This person rents their home and is caught between the landlord and the association, each pushing a fine or a problem onto the other.",
  director_money: "This person serves on the board, and the association's money or books are wrong, or they cannot get into the bank accounts or records.",
  empty_seats: "This person serves on the board, and board seats are empty because directors resigned or were never filled.",
  // 下面到 call_meeting 六句不是“什么时候递某个功能”，只改别处行为：jimmy 批之前不接进网站 AI。（do_it_all、shut_out 同列。）
  dug_elsewhere: "The digging or construction this person complains about is on someone else's lot, not on their own home or on common property.",
  shut_out: "This person is a director and was made to leave, or was kept out of, a closed board session.",
  do_it_all: "In their latest message this person asks us to handle or write everything for them.",
  election: "An election is coming and this person or their side is running, so they want to win it.",
  removing: "Owners have already started signing, calling a meeting or voting in order to remove directors.",
  call_meeting: "This person wants the association to hold a special meeting of the owners.",
  fined: "The association has fined the person writing this. It must be the writer themselves, not another owner they mention or someone in a news story.",
  noticed: "The association has sent the person writing this a violation notice or warning, or says they are breaking a rule. It must be the writer themselves, not another owner they mention or someone in a news story.",
  charged: "The association has billed the person writing this, or added charges to their own account, other than something it calls a fine. It must be the writer themselves, not another owner they mention or someone in a news story.",
  collecting_votes: "An election or vote is under way, or meetings and elections keep failing because too few owners take part, and this person's side has to collect more proxies, ballots or owners.",
  watch_count: "This person is worried that ballots or proxies will be tampered with, opened early or counted unfairly.",
  owners_not_asked: "A special charge, dues increase, loan or rule change affects every home, and the owners have not had their say or are about to vote.",
  others_too: "Other owners in this person's own homeowner or condo association have the same problem with it, and this person wants to deal with it together with them.",
  is_it_allowed: "This person is asking whether the association is allowed to do something, or which rule lets it.",
} as const;

export type Sign = keyof typeof SIGNS;
