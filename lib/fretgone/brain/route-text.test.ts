import assert from "node:assert/strict";
import { clean, routeText } from "./route-text";
import { pickRoutes } from "./similar-routes";

assert.equal(clean("书面批准设计，引 Fla. Stat. 720.3075(4) 和定义"), "书面批准设计，引 和定义");
assert.ok(!/\d|§|Civ|5200/.test(clean("限期交账本（加州 Civ 5200 记录查阅与罚则，原文本帖没读）")));
assert.equal(clean("Maple Run 的主席收了 $1,200，30 天内回"), "某某 的主席收了 那笔钱，几 天内回");
assert.equal(clean("HOA 的 CC&R 怎么写"), "HOA 的 CC&R 怎么写");
assert.equal(clean("ask Bill Moss to return the $200 by June 4"), "ask X to return the the amount by X N");
assert.equal(clean("评论称邻居会赢，先查章程"), "先查章程");
const r = routeText("账上更正", [{ from: "业主", to: "董事会", asks: "书面撤销", then: "答复" }, { from: "业主", to: "账户", asks: "期限前确认", then: "" }]);
assert.equal(r?.steps, "业主→董事会：书面撤销；然后：答复\n业主→账户：期限前确认");
assert.equal(routeText("经验帖，无具体纠纷", [{ asks: "a" }, { asks: "b" }]), undefined);
assert.equal(routeText("完", [{ asks: "只有一步" }]), undefined);

const f = (d: number, steps: string, v: number[]) => ({ d, steps, v, endsWhen: "e" });
assert.deepEqual(pickRoutes([f(0.3, "a", [1, 0]), f(0.31, "a2", [1, 0.01]), f(0.4, "b", [0, 1]), f(0.9, "far", [1, 1])]).map((x) => x.steps), ["a", "b"]);
assert.deepEqual(pickRoutes([f(0.7, "far", [1, 0])]), []);
console.log("route-text ok");
