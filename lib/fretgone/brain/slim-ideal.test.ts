// 实验脚本 scripts/slim-ideal.ts 里纯代码的部分。
import assert from "node:assert/strict";
import { knowledge, sentences } from "../../../scripts/slim-ideal";

// 引注缩写后面不断句（二十帖 g70lg0：“Va. Code §55.1-1819.” 被切成半句）。
for (const cite of ["Va. Code §55.1-1819", "Fla. Stat. §720.303(5)", "Md. Code, Real Prop. §11B-112", "Mass. Gen. Laws ch. 183A", "N.J.S.A. 45:22A-44", "W. Va. Code §36B-3-118", "Conn. Gen. Stat. §47-260", "Ariz. Rev. Stat. §33-1805", "Mich. Comp. Laws §559.157", "Ky. Rev. Stat. §381.197", "R.I. Gen. Laws §34-36.1-3.18", "Or. Rev. Stat. §94.670", "Me. Rev. Stat. tit. 33, §1603", "Cal. Gov. Code §12955"])
  assert.deepEqual(sentences(`The board must answer under ${cite}. Please reply to this email.`), [`The board must answer under ${cite}.`, "Please reply to this email."], cite);

// 知识句：原话正则认不出、卡上格子认得出的也要上页；出来的是整句，不是 “yes” 这种零件。
assert.deepEqual(knowledge("The HOA says my fence has to go.", [{ who: "owner", has: ["none"] }]), []);
assert.match(knowledge("The HOA says my fence has to go.", [{ who: "tenant", has: ["none"] }])[0], /I rent this home/);
const held = knowledge("The HOA says my fence has to go.", [{ who: "owner", has: ["approval_on_paper", "photos", "emails"] }]).join(" ");
assert.match(held, /I have an approval for this/);
assert.match(held, /I have photos and the emails and can send copies/);
assert.match(knowledge("I paid $300 on May 2.", [])[0], /I paid \$300 on May 2/);
console.log("slim-ideal ok");
