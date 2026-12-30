# 租房搜索的规矩

从仓库根的 CLAUDE.md 原样挪来（2026-12-29）。评测脚本什么时候跑，见 `lib/chat/coliving/CLAUDE.md` 最后一节。

速查：
- 产品方向：LLM-native。查询理解集中在 `lib/rental/query-plan.ts` 的
  `planQuery`（运行时与评测共用的唯一入口），正则只做兜底，硬筛选"偏严格"
  （只剔除可证明违反的，**沉默不算违反**），排序交给语义 rerank + 偏好。
- 约束是**集合**不是单值：`cities` / `bedroomsAnyOf` 列了备选就全部列出，
  按 OR 处理。"列了多个所以整条不筛"是已经修掉的老 bug，别改回去。
- `searchRental` 严格模式是默认；旧"换一个"级联**保留勿删**，
  `SEARCH_LEGACY_PICK_ONE=1` 回退。理解层回退：`SEARCH_PLANNER_OFF=1`。
