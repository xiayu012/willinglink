#!/usr/bin/env bash
# 把模型接进 ComfyUI。两个来源，先到先得：
# 1. RunPod 模型缓存（首选，2026-12-18 定）：模型放在老板的 Hugging Face 私有仓库（端点上设 HF_MODEL_REPO），
#    RunPod 提前铺到显卡机器的本地盘，在 /runpod-volume/huggingface-cache/hub/models--<org>--<repo>/snapshots/<版本>/。
#    仓库里的布局跟 ComfyUI 一样：models/<文件夹>/...、custom_nodes/<节点包>/...
# 2. 网络卷（退路）：/runpod-volume/models/...、/runpod-volume/custom_nodes/...，和老板的 comfy-library 云盘同样布局。
# 逐个文件做软链接，原有的文件不动。
set -u
roots=()
if [ -n "${HF_MODEL_REPO:-}" ]; then
  snap="/runpod-volume/huggingface-cache/hub/models--${HF_MODEL_REPO//\//--}/snapshots"
  # 机器上可能还留着旧版本：先接最新铺下来的那版，它没有的再从旧的里补
  if [ -d "$snap" ]; then
    while read -r dir; do roots+=("$dir"); done < <(ls -dt "$snap"/*/)
  fi
fi
roots+=("/runpod-volume")
for root in "${roots[@]}"; do
  for base in models custom_nodes; do
    [ -d "$root/$base" ] || continue
    (cd "$root/$base" && find -L . -type f) | while read -r f; do
      dest="/comfyui/$base/${f#./}"
      mkdir -p "$(dirname "$dest")"
      [ -e "$dest" ] || ln -s "$root/$base/${f#./}" "$dest"
    done
  done
done
echo "stream-comfy: linked $(find /comfyui/models /comfyui/custom_nodes -type l | wc -l) files from: ${roots[*]}"
