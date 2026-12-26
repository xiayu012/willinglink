"""改图用的千问（Qwen-Image-Edit-2511）三个模型，一个节点一起装。

三个文件约 30GB，只有改图用得到。放在主分支上的话，画新图的机器开机也要多下这 30GB，
所以放在同一个私有仓库的 qwen 分支，第一次真要改图时才下到本机盘；下过的机器直接用。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。
"""

import os
import shutil

import folder_paths
import nodes

BRANCH = "qwen"
UNET = "qwen_image_edit_2511_fp8mixed.safetensors"
CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
VAE = "qwen_image_vae.safetensors"
FILES = [("vae", VAE), ("text_encoders", CLIP), ("diffusion_models", UNET)]


def fetch():
    from huggingface_hub import hf_hub_download

    for kind, name in FILES:
        dest = os.path.join(folder_paths.models_dir, kind, name)
        if os.path.exists(dest):
            continue
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        # 先下到旁边再挪过去：下到一半断了，不会留下一个残的当成好的
        got = hf_hub_download(
            os.environ["HF_MODEL_REPO"],
            f"models/{kind}/{name}",
            revision=BRANCH,
            local_dir=os.path.join(folder_paths.models_dir, ".qwen-download"),
        )
        shutil.move(got, dest)
        print(f"stream-qwen: fetched {name}", flush=True)


class StreamQwen:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}

    RETURN_TYPES = ("MODEL", "CLIP", "VAE")
    FUNCTION = "load"
    CATEGORY = "stream"

    def load(self):
        fetch()
        (model,) = nodes.UNETLoader().load_unet(UNET, "default")
        (clip,) = nodes.CLIPLoader().load_clip(CLIP, "qwen_image")
        (vae,) = nodes.VAELoader().load_vae(VAE)
        return (model, clip, vae)


NODE_CLASS_MAPPINGS = {"StreamQwen": StreamQwen}
print("stream-qwen: ready", flush=True)
