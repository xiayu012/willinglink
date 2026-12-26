# 老板的 ComfyUI 工作流（Lonecats Illu v26.1）的出图 worker：RunPod Serverless，按需开机，画完就关。
# 只装 ComfyUI 和节点包。模型在网络卷（/runpod-volume/models），工作流本身存在网站的数据库里，
# 每一单由网站连同提示词、种子一起交过来（lib/stream/comfy），这里不放任何工作流内容。
FROM runpod/worker-comfyui:5.10.0-base

# 装到 ComfyUI 真正用的那个环境：不写的话，在 /comfyui 底下跑 uv 会装进 comfy-cli 自己的 .venv，
# 启动时用的 /opt/venv 里就缺包（2026-12-18 第一次构建：cv2、pywt 都没装上）。
ENV VIRTUAL_ENV=/opt/venv

# 工作流里的放大节点（RelayVSR）要 2026 年 11 月以后的 ComfyUI，稳定版没有，换成主干。
# 基础镜像里的 torch 不许被节点包的依赖换掉：记下版本当约束。
RUN uv pip freeze | grep -iE '^(torch|torchvision|torchaudio)==' > /torch.txt && cat /torch.txt \
    && git clone --depth 1 https://github.com/comfyanonymous/ComfyUI /tmp/comfy \
    && cp -r /tmp/comfy/. /comfyui/ && rm -rf /tmp/comfy \
    && uv pip install -r /comfyui/requirements.txt -c /torch.txt

# 工作流用到的 11 个节点包（2026-12-16 从工作流里认出来的）。
COPY packs.txt /packs.txt
RUN cd /comfyui/custom_nodes \
    && while read -r repo; do \
         [ -z "$repo" ] && continue; \
         git clone --depth 1 "https://github.com/$repo" || exit 1; \
       done < /packs.txt \
    && for r in /comfyui/custom_nodes/*/requirements.txt; do \
         uv pip install -r "$r" -c /torch.txt || exit 1; \
       done \
    && uv pip install "transformers>=4.50.3,<5" "huggingface-hub<1.0" -c /torch.txt

# 看图写提示词的节点要一个特别版 llama-cpp-python，作者的安装脚本自己挑轮子、核对指纹。
RUN cd /comfyui/custom_nodes/ComfyUI_LC_Vision_nodes && python install.py

# 装完能不能起来，在这里就试，不要等到线上开机才发现。
# 有任何节点包导入失败就构建失败。
RUN cd /comfyui && timeout 600 python main.py --quick-test-for-ci --cpu 2>&1 | tee /tmp/quick.log \
    && ! grep -q "IMPORT FAILED" /tmp/quick.log

# 网络卷里的模型按原来的文件夹接进 ComfyUI（不只是官方那几类：LLM、sam3、depthanything 这些也要）。
COPY link-models.sh /link-models.sh
RUN chmod +x /link-models.sh
CMD ["/bin/bash", "-c", "/link-models.sh && exec /start.sh"]
