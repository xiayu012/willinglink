// 事情该到每一户手里、车里却只有他个人那封信时，由代码补上那一步（2026-12-24）。做法照 first-step.ts：只看本人自己的话，认不出就不加，宁可漏。
// 三种：花钱或改规矩要全体表态；别的户也遇到；选举罢免要按户追票。路本身在 lib/fretgone/card/paths.ts。
import { isRenter } from "@/lib/fretgone/features/home-kind";

export type EveryHome = {
  fork: "put-it-to-every-home" | "others-have-it-too" | "run-the-vote";
  /** 放进车里的那一步 */
  add: string;
  /** 车里或写过的信里已经有其中一样，就不用补 */
  has: readonly string[];
};

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|cc&rs?)\b|协会|董事会|业委会|公寓|业主大会/i;

const VOTE_TOPIC = /\b(elect\w*|recall\w*|votes?|voting|ballots?|prox(y|ies)|quorum)\b|选举|改选|换届|罢免|表决|投票|委托票/i;
/** 票凑不够、要一户一户去收。 */
const CHASING = /\b(collect\w*|gather\w*|round\w* up|chas\w+|need\w*|get(ting)?) (\w+ ){0,3}(prox(y|ies)|ballots|signed votes|more votes|enough (votes|owners|homes|people))\b|\bnot (get(ting)? )?enough (votes|owners|people|prox(y|ies)|ballots)\b|\b(miss(ed|ing)?|no|short of|never (make|made|reach\w*)|(couldn'?t|can'?t|didn'?t|don'?t|failed to) (make|meet|get|reach\w*)) (a |the )?quorum\b|凑.{0,6}(票|人数)|票(数)?不够|人数不够|没到法定人数|收委托票/i;

/** 担心点票做手脚：放各方认领那张单子，上面有现成的监票清单。 */
const WATCHING = /\b(seal\w*|tamper\w*|observ\w*|watch\w*) (\w+ ){0,3}(ballots?|prox(y|ies)|votes?|count\w*)\b|\b(ballots?|prox(y|ies)|votes?) (\w+ ){0,3}(sealed|tampered|opened early|counted (in secret|privately)|went missing|disappear\w*)\b|监票|封存(选)?票|选票.{0,8}(被拆|不见|做手脚)/i;

const BIG_CHANGE = /\b(special assessments?|assessment increase|(rais\w+|increas\w+) (the |our )?(monthly )?(dues|assessments)|dues increase|amend\w*|governing documents|ratif\w+|declaration|cc&rs?|bylaws|(take|took|taking) (out )?a loan|association loan)\b|摊派|加收|涨会费|改章程|修改章程|章程修正|贷款/i;
/** 全体的份被跳过了，或正要全体表态。 */
const EVERY_OWNER = /\b(without (a |an |any )?(owners?['’]? |homeowners?['’]? |member(ship)?s?['’]? )?(vote|approval|consent)|without (asking|consulting|telling|notifying) (the |any |all )?(owners|homeowners|residents|members|us|anyone)|(owners|homeowners|members|residents|we) (never|did not|didn'?t) (get to )?vot\w+|no (owner|homeowner|member(ship)?)s? vote|(need|needs|needed) (the )?(owners|homeowners|members)['’]? ?(to )?(vote|approv\w+)|(all|every) (\d+\+? )?(owners?|homeowners?|homes?|units?|of us)\b[^.!?\n]{0,40}\bvot\w+|we need to vote|vote ['"“”‘’]?(yes|no)\b|if we all vote)|没(有)?(经|问)(过)?业主|业主(都)?没(有)?(投票|表决|同意)|没(有)?(让|经过)(业主|大家)(投票|表决)|(全体|所有)业主.{0,8}(投票|表决|同意)/i;

const OTHERS = /\b(neighbou?rs|(other|several|many|multiple|a (few|number|bunch) of|a lot of) (of )?(us|the )? ?(owners|homeowners|residents|units|homes|people|families))\b[^.!?\n]{0,80}\b(same (problem|issue|thing|letters?|fines?|notices?|situation)|(are|were|have been) (also|all)|also (got|received|been|are)|(all )?(got|received) (the )?(same|one|letters?|fines?|notices?)|too\b|(upset|frustrated|fed up|affected))|\b(several|many|a (few|number) of|a lot) of us\b|邻居.{0,8}(也都?|都)(收到|被|遇到|不满|有)|好几户|很多(户|业主|住户|邻居).{0,8}(也|都)/i;
/** 别人没被罚：那是只罚他一个，不是大家都遇到。 */
const ONLY_ME = /\b(wasn'?t|weren'?t|not|never|nobody|no one( else)?)\b[^.!?\n]{0,25}\b(fined|cited|notified|warned|letters?|notices?)\b|\b(only|just) me\b|只(罚|针对)(了)?我/i;

export function needsEveryHome(said: string): EveryHome | null {
  if (!ASSOCIATION.test(said) || isRenter(said)) return null;
  if (VOTE_TOPIC.test(said) && CHASING.test(said)) return { fork: "run-the-vote", add: "petition", has: ["petition"] };
  if (VOTE_TOPIC.test(said) && WATCHING.test(said)) return { fork: "run-the-vote", add: "who-handles", has: ["who-handles", "hold-election"] };
  if (BIG_CHANGE.test(said) && EVERY_OWNER.test(said)) return { fork: "put-it-to-every-home", add: "ask-owners", has: ["ask-owners", "amendment-vote", "special-assessment-vote"] };
  if (said.split(/(?<=[.!?。！？])\s*|\n+/).some((s) => OTHERS.test(s) && !ONLY_ME.test(s))) return { fork: "others-have-it-too", add: "ask-owners", has: ["ask-owners", "group-action", "petition", "who-handles"] };
  return null;
}
