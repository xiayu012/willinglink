# 在已经跑稳的那版镜像（Dockerfile.base，2026-12-18 构建）上只加一层改图用的千问节点。
# 底下不重新构建：那一版用的是当时的 ComfyUI 主干，重新构建会换成今天的主干，同一个种子可能画出另一张图。
# 要换底时：改 Dockerfile.base，把它构建出来，再改这里的版本号。
FROM ghcr.io/xiayu012/stream-comfy:68bb5ddd06c380fbe516c4221849cc6c44e98cb8
COPY qwen-node /comfyui/custom_nodes/stream-qwen
# 节点登记得上才算构建成功
RUN cd /comfyui && timeout 600 python main.py --quick-test-for-ci --cpu 2>&1 | tee /tmp/quick.log \
    && ! grep -q "IMPORT FAILED" /tmp/quick.log && grep -q "stream-qwen: ready" /tmp/quick.log
