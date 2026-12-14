# stream-gpu：信息流自己的出图服务

RunPod Serverless worker，跑开源 FLUX.2 Klein 4B，输入是「出图过程本身」：几份种子噪声的加权混合 + 几句提示词向量的加权混合（见 handler.py 开头）。

部署（RunPod 控制台 → Serverless → New Endpoint → 从 GitHub 构建，或本机 docker build 推到镜像仓库）：
- Dockerfile 路径 `workers/stream-gpu/Dockerfile`，构建上下文 `workers/stream-gpu`
- GPU 选 24GB 档；Max workers 1；Idle timeout 5–10 秒；Active workers 0（没请求不收钱）
- 挂网络卷（模型缓存在 `/runpod-volume/hf-cache`，第一次冷启动会下载约十几 GB）
- 网站调用 `https://api.runpod.ai/v2/<endpoint>/runsync`，Vercel 环境变量 `RUNPOD_ENDPOINT_ID`、`RUNPOD_API_KEY`
