#!/bin/sh
# 一键流程：sh run_topic.sh <主题...>  = 各主题依次：摘句 + 自动联网兜底 → 对账 → 读点名条文核对存疑（verify.mjs）→ 分类 → 重写 law-sweeps 记录 → 跑测试 → 自检
# 花钱全部经 paid.mjs 走 scripts/paid-batch.mjs：每批先过考题、问过的不再问、查余额留底、按考题实价估价。
# 整次扫描默认不设上限（jimmy 12-21 去掉），要设就给 LAW_SWEEP_MAX_USD；任何一批停下（没钱、考题错、超上限）就整个停，已问到的都存着，重跑只补剩下的。
# 主题依次跑、不并行：并行时几批同时开工，各自以为还有整份上限，合起来会超。
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE" || exit 1; mkdir -p out
[ -n "$AI_GATEWAY_API_KEY" ] || { echo "缺少环境变量 AI_GATEWAY_API_KEY"; exit 1; }
[ $# -gt 0 ] || { echo "用法：sh run_topic.sh <主题...>"; exit 1; }
LAW_SWEEP_RUN_AT=$(date -u +%Y-%m-%dT%H:%M:%S.000Z); export LAW_SWEEP_RUN_AT
PY=$(command -v python3 || command -v python)
# FROM_STEP=verify：摘句和对账的结果已在 out 里，只重跑核对存疑（改了 verify.mjs 时用，不重花摘句的钱）。
timeout 900 node fetch_manual.mjs | tail -12  # 最多 15 分钟，卡住也不拖整次扫描
node chapters.mjs   # 每州整章在不在本地；整章齐全的州摘句后不再联网搜
for t in "$@"; do
  if [ "$FROM_STEP" = verify ]; then node verify.mjs "$t" || exit $?; continue; fi
  node extract.mjs "$t" --fallback > "out/$t.extract.log" 2>&1; rc=$?
  head -4 "out/$t.extract.log"; grep -A12 '^STOP' "out/$t.extract.log"
  [ $rc -eq 0 ] || { echo "摘句 $t 停下（退出码 $rc），后面不跑"; exit $rc; }
  node audit.mjs "$t" || exit $?
  node verify.mjs "$t" || exit $?
done
PYTHONIOENCODING=utf8 $PY make_sweeps.py "$@" && cd "$HERE/../.." && node workers/gmail/law-sweeps.test.mjs | tail -1
cd "$HERE" && $PY selftest.py "$@"
