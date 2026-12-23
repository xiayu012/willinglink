import assert from "node:assert/strict";
import { fineStory, isSued, moneyStory, recordsWanted } from "./own-facts";

const OK = "Oklahoma condo. They placed a lien on my condo and are suing me for $6k. In November it was only $3,900. My son, who has a TBI and PTSD, moved back in with me last June. They fined me for having 4 dogs, which I don't. My son had a mental health crisis, police came, and the security guard called it a noise violation, so I was fined. Fined for an electric griddle plugged into the outside outlet. None of these are in the bylaws or covenants. I was behind on my dues but I paid those plus the returned check fees. They charged me for credit reporting and their legal fees. I asked for the budget, which the bylaws say we get on December 31, they refused. They also want my son's medical records. How is that legal? I literally do not know what to do.";
assert.equal(moneyStory(OK), "The association placed a lien on my condo and is suing me for $6k. In November it was only $3,900. I was behind on my dues but I paid those plus the returned check fees. The association charged me for credit reporting and its legal fees.");
assert.equal(fineStory(OK), "The association fined me for having 4 dogs, which I don't. Fined for an electric griddle plugged into the outside outlet. None of these are in the bylaws or covenants.");
assert.doesNotMatch(moneyStory(OK) + fineStory(OK), /crisis|police|PTSD|budget/);
assert.equal(moneyStory("我的公寓被协会起诉了，欠 $6000。"), "");
assert.ok(isSued(OK));
assert.ok(isSued("We were served last week."));
assert.ok(isSued("I just got a summons from the county court."));
for (const x of ["I served on the board.", "I was served as president for 3 years", "I want to sue them.", "I was served with a violation notice.", "What happens if they sue me?", "I'm worried I could be fined."]) assert.ok(!isSued(x), x);
assert.equal(recordsWanted(OK), "my son");
assert.equal(recordsWanted("They are demanding my medical records before they decide."), "me");
assert.equal(recordsWanted("My mother uses a walker. The manager asked for her diagnosis."), "my mother");
assert.equal(recordsWanted("They want my payment records."), "");
console.log("own facts ok");
