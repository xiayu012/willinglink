#!/bin/sh
# 一键流程：sh run_topic.sh <主题...>  = 各主题同时（并行）摘句 + 自动联网兜底（24 路并发）→ 分类 → 重写 law-sweeps 记录 → 跑 law-sweeps 测试
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE" || exit 1; mkdir -p out
[ -n "$AI_GATEWAY_API_KEY" ] || { echo "缺少环境变量 AI_GATEWAY_API_KEY"; exit 1; }
PY=$(command -v python3 || command -v python)
for t in "$@"; do (node extract.mjs "$t" --fallback 2>&1 | grep -v Syntax | head -3) & done
wait
for t in "$@"; do node audit.mjs "$t" & done
wait
PYTHONIOENCODING=utf8 $PY make_sweeps.py "$@" && cd "$HERE/../.." && node workers/gmail/law-sweeps.test.mjs | tail -1
cd "$HERE" && $PY selftest.py "$@"
