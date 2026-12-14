# RunPod Serverless 出图 worker。模型权重不打进镜像：第一次冷启动下载到网络卷（HF_HOME），之后直接读卷。
FROM pytorch/pytorch:2.7.1-cuda12.6-cudnn9-runtime
ENV HF_HOME=/runpod-volume/hf-cache \
    HF_HUB_ENABLE_HF_TRANSFER=1 \
    PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt hf_transfer
COPY handler.py .
CMD ["python", "-u", "handler.py"]
