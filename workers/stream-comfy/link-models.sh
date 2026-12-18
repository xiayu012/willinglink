#!/usr/bin/env bash
# 网络卷的布局和老板那个云盘一样：/runpod-volume/models/<文件夹>/...，
# 还有 /runpod-volume/custom_nodes/<节点包>/...（比如 controlnet_aux 的 ckpts）。
# 逐个文件做软链接，原有的文件不动。工作流里 Windows 写法的路径（子文件夹\文件名）由网站交单时换成斜杠。
set -u
V=/runpod-volume
for base in models custom_nodes; do
  [ -d "$V/$base" ] || continue
  (cd "$V/$base" && find . -type f) | while read -r f; do
    dest="/comfyui/$base/${f#./}"
    mkdir -p "$(dirname "$dest")"
    [ -e "$dest" ] || ln -s "$V/$base/${f#./}" "$dest"
  done
done
echo "stream-comfy: linked $(find /comfyui/models /comfyui/custom_nodes -type l | wc -l) files from the volume"
