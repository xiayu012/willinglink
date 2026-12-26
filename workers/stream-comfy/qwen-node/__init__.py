"""改图用的千问（Qwen-Image-Edit-2511）三个模型加八步加速包，一个节点一起装。

三个文件约 30GB，只有改图用得到。放在主分支上的话，画新图的机器开机也要多下这 30GB，
所以放在同一个私有仓库的 qwen 分支，第一次真要改图时才下到本机盘；下过的机器直接用。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。

一定要带加速包（八步、cfg 1）：2026-12-26 同一张图试过，不带的话每改一次颜色就硬一截、
叫猫躺下它还坐着；带上以后连改三次都对，树叶也更贴原图，四次改动从四分多钟降到一分半。
"""

import hashlib
import os
import shutil

import folder_paths
import nodes
import torch

from .changed import closer, keep_changed, put_back

BRANCH = "qwen"
UNET = "qwen_image_edit_2511_fp8mixed.safetensors"
CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
VAE = "qwen_image_vae.safetensors"
LORA = "Qwen-Image-Edit-2511-Lightning-8steps-V1.0-bf16.safetensors"
# 公开的加速包（Apache 2.0），钉在试过的那一版
LORA_REPO = "lightx2v/Qwen-Image-Edit-2511-Lightning"
LORA_REVISION = "107d238d68b8387e32843d0b4a2e24ceb0d3ad86"
# FireRed-Image-Edit-1.1（小红书在千问底子上做的，Apache 2.0；jimmy 2026-12-26 选它换掉千问）。
# 读字的模型和 VAE 跟千问是同一套，照旧从 qwen 分支拿。主模型官方只放了 41GB 的全精度和压得很小的 GGUF，
# 24G 卡用别人从官方转好的 fp8（21GB）。都钉死版本，并对指纹。
FIRE = "FireRed-Image-Edit-1.1_fp8mixed_comfy.safetensors"
FIRE_LORA = "FireRed-Image-Edit-1.1-Lightning-8steps-v1.2.safetensors"


def mine(kind, name):
    """老板私有仓库 qwen 分支里的文件"""
    path = f"models/{kind}/{name}"
    return (os.environ["HF_MODEL_REPO"], BRANCH, path, kind, name, None)


WORDS = [("vae", VAE), ("text_encoders", CLIP)]


def qwen_files():
    return [mine(*f) for f in [*WORDS, ("diffusion_models", UNET)]] + [
        (LORA_REPO, LORA_REVISION, LORA, "loras", LORA, None)
    ]


def fire_files():
    return [mine(*f) for f in WORDS] + [
        (
            "cocorang/FireRed-Image-Edit-1.1-FP8_And_BF16",
            "587fe19ea1965d3dbfca831f90c8f6c674e302bc",
            FIRE,
            "diffusion_models",
            FIRE,
            "2714d9b134f421925898516e554c245fcaa12db58f5cbbc4db479f85296770df",
        ),
        (
            "FireRedTeam/FireRed-Image-Edit-1.1-ComfyUI",
            "8625b60ec52d4fa0d128d8a6ebc8adba296f8592",
            FIRE_LORA,
            "loras",
            FIRE_LORA,
            "e8089300fd0b76c0bb3441ff64509258e95b483cc7c5a6f955add907d6c8177d",
        ),
    ]


def check(path, sha256):
    with open(path, "rb") as f:
        got = hashlib.file_digest(f, "sha256").hexdigest()
    if got != sha256:
        os.remove(path)
        raise ValueError(f"{os.path.basename(path)}: sha256 is {got}")


def fetch(wanted):
    from huggingface_hub import hf_hub_download

    for repo, revision, path, kind, name, sha256 in wanted:
        dest = os.path.join(folder_paths.models_dir, kind, name)
        if os.path.exists(dest):
            continue
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        # 先下到旁边再挪过去：下到一半断了，不会留下一个残的当成好的
        got = hf_hub_download(
            repo,
            path,
            revision=revision,
            local_dir=os.path.join(folder_paths.models_dir, ".qwen-download"),
        )
        if sha256:
            check(got, sha256)
        shutil.move(got, dest)
        print(f"stream-qwen: fetched {name}", flush=True)


def load(unet, lora):
    (model,) = nodes.UNETLoader().load_unet(unet, "default")
    (model,) = nodes.LoraLoaderModelOnly().load_lora_model_only(model, lora, 1.0)
    (clip,) = nodes.CLIPLoader().load_clip(CLIP, "qwen_image")
    (vae,) = nodes.VAELoader().load_vae(VAE)
    return (model, clip, vae)


def tensor(x):
    return torch.from_numpy(x).float().unsqueeze(0)


class StreamQwen:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}

    RETURN_TYPES = ("MODEL", "CLIP", "VAE")
    FUNCTION = "load"
    CATEGORY = "stream"

    def load(self):
        fetch(qwen_files())
        return load(UNET, LORA)


class StreamFireRed(StreamQwen):
    def load(self):
        fetch(fire_files())
        return load(FIRE, FIRE_LORA)


class StreamKeepChanged:
    """只留真改了的地方，别处用回上一张。"""

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"old": ("IMAGE",), "new": ("IMAGE",)}}

    RETURN_TYPES = ("IMAGE", "MASK")
    FUNCTION = "keep"
    CATEGORY = "stream"

    def keep(self, old, new):
        out, mask = keep_changed(old[0].cpu().numpy(), new[0].cpu().numpy())
        return tensor(out), tensor(mask)


class StreamCloser:
    """把改了的那一块裁出来放大，好让他自己的画图模型在上面再描一遍。"""

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"image": ("IMAGE",), "mask": ("MASK",)}}

    RETURN_TYPES = ("IMAGE", "STREAM_BOX")
    FUNCTION = "crop"
    CATEGORY = "stream"

    def crop(self, image, mask):
        out, box = closer(image[0].cpu().numpy(), mask[0].cpu().numpy())
        return tensor(out), box


class StreamPutBack:
    """描好的那一块缩回去，只盖在改了的地方。"""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "mask": ("MASK",),
                "patch": ("IMAGE",),
                "box": ("STREAM_BOX",),
            }
        }

    RETURN_TYPES = ("IMAGE",)
    FUNCTION = "put"
    CATEGORY = "stream"

    def put(self, image, mask, patch, box):
        return (
            tensor(
                put_back(
                    image[0].cpu().numpy(),
                    mask[0].cpu().numpy(),
                    patch[0].cpu().numpy(),
                    box,
                )
            ),
        )


NODE_CLASS_MAPPINGS = {
    "StreamQwen": StreamQwen,
    "StreamFireRed": StreamFireRed,
    "StreamKeepChanged": StreamKeepChanged,
    "StreamCloser": StreamCloser,
    "StreamPutBack": StreamPutBack,
}
print("stream-qwen: ready", flush=True)
