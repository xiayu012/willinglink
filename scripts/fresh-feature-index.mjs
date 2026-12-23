// 测试第一行 import 它：先按磁盘上的功能文件重新生成名单，再去读名单（名单不进仓库，见 gen-feature-index.mjs）。
import { write } from "./gen-feature-index.mjs";

write();
