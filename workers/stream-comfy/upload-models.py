# 一次性：在一台 RunPod CPU 小机器上，把老板 comfy-library 云盘里的模型传进他的 Hugging Face 私有仓库，
# 给 RunPod 模型缓存用（布局跟 ComfyUI 一样：models/...、custom_nodes/...）。
# 机器上要设 HF_TOKEN（写权限，放在 RunPod Secrets 里）和 HF_REPO（比如 someone/comfy-models）。
# 云盘挂在 /workspace，文件在 /workspace/comfy 下。传完打印 DONE，机器由人删掉。
import os, subprocess, sys

# 用 uv 跑最省事（机器上的 python 可能没有 pip）：
#   uv run --python 3.12 --with "huggingface_hub[hf_xet]>=0.34" python upload-models.py
try:
    from huggingface_hub import HfApi
except ImportError:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "huggingface_hub[hf_xet]>=0.34"], check=True)
    from huggingface_hub import HfApi

repo = os.environ["HF_REPO"]
vol = os.environ.get("SRC", "/workspace/comfy")
# 全球云盘不让在上面写临时文件，上传工具又要在要传的文件夹里记进度：在 /tmp 里搭一份软链接，从那里传。
src = "/tmp/upload-tree"
for part in ("models", "custom_nodes"):
    if os.path.isdir(os.path.join(vol, part)) and not os.path.exists(os.path.join(src, part)):
        os.makedirs(src, exist_ok=True)
        subprocess.run(["cp", "-rs", os.path.join(vol, part), os.path.join(src, part)], check=True)
api = HfApi(token=os.environ["HF_TOKEN"])
api.create_repo(repo, private=True, exist_ok=True)
# 只传工作流要用的：模型和节点包自带的权重；不传节点包压缩包、工具，也不传工作流用不到的成人内容检测器。
skip = ["node_packs/**", "tools*", "**/penis*", "**/vagina*", "**/female-breast*", "**/*.tar.gz"]
total = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(src, followlinks=True) for f in fs)
print(f"uploading {src} ({total/1e9:.1f} GB on disk) to {repo}", flush=True)
api.upload_large_folder(
    repo_id=repo,
    repo_type="model",
    folder_path=src,
    allow_patterns=["models/**", "custom_nodes/**"],
    ignore_patterns=skip,
    num_workers=8,
)
print("DONE", flush=True)
