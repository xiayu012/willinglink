#!/bin/sh
# 一键流程：sh run_topic.sh <主题...>  = 开工闸 → 各主题并行摘句 + 自动联网兜底 → 对账 → 分类 → 重写 law-sweeps 记录 → 跑测试 → 自检
# 开工闸（budget.mjs）决定每个主题跑全量还是先跑小样（新问法先小样），并查余额、估价。
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE" || exit 1; mkdir -p out
[ -n "$AI_GATEWAY_API_KEY" ] || { echo "缺少环境变量 AI_GATEWAY_API_KEY"; exit 1; }
node budget.mjs "$@" || exit $?
rm -f out/STOP_GATEWAY
stop() { [ -f out/STOP_GATEWAY ] && { echo "STOP: 网关拒绝（$(cat out/STOP_GATEWAY)），余额可能用完了，后面的步骤不跑"; exit 2; }; return 0; }
plan() { node -e "const p=require('./out/plan.json')['$1'];console.log(p.$2)"; }
PY=$(command -v python3 || command -v python)
FULL=""; SAMPLED=""
for t in "$@"; do
  if [ "$(plan "$t" mode)" = sample ]; then
    S=$(node -e "console.log(require('./out/plan.json')['$t'].states.join(','))")
    (node extract.mjs "$t" "$S" --fallback 2>&1 | grep -v Syntax | tail -12) &
    SAMPLED="$SAMPLED $t"
  else
    (node extract.mjs "$t" --fallback 2>&1 | grep -v Syntax | head -3) &
    FULL="$FULL $t"
  fi
done
wait
stop
for t in $SAMPLED; do STATES=$(node -e "console.log(require('./out/plan.json')['$t'].states.join(','))") node audit.mjs "$t" & done
for t in $FULL; do node audit.mjs "$t" & done
wait
stop
for t in $SAMPLED; do touch "out/$(plan "$t" marker)"; done
if [ -n "$SAMPLED" ]; then
  echo "小样已跑完:$SAMPLED。先看 out/<主题>.json 和 .audit.json 里这几个辖区的结果，问法没问题再跑一次同样的命令就是全量。"
fi
[ -n "$FULL" ] || exit 5
PYTHONIOENCODING=utf8 $PY make_sweeps.py $FULL && cd "$HERE/../.." && node workers/gmail/law-sweeps.test.mjs | tail -1
cd "$HERE" && $PY selftest.py $FULL
