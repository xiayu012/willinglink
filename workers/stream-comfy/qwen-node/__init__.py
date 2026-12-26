"""改图用的千问（Qwen-Image-Edit-2511）三个模型加八步加速包，一个节点一起装。

三个文件约 30GB，只有改图用得到。放在主分支上的话，画新图的机器开机也要多下这 30GB，
所以放在同一个私有仓库的 qwen 分支，第一次真要改图时才下到本机盘；下过的机器直接用。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。

一定要带加速包（八步、cfg 1）：2026-12-26 同一张图试过，不带的话每改一次颜色就硬一截、
叫猫躺下它还坐着；带上以后连改三次都对，树叶也更贴原图，四次改动从四分多钟降到一分半。
"""

import os
import shutil

import folder_paths
import nodes
import torch

from .changed import closer, keep_changed, put_back, recolored

BRANCH = "qwen"
UNET = "qwen_image_edit_2511_fp8mixed.safetensors"
CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
VAE = "qwen_image_vae.safetensors"
LORA = "Qwen-Image-Edit-2511-Lightning-8steps-V1.0-bf16.safetensors"
# 公开的加速包（Apache 2.0），钉在试过的那一版
LORA_REPO = "lightx2v/Qwen-Image-Edit-2511-Lightning"
LORA_REVISION = "107d238d68b8387e32843d0b4a2e24ceb0d3ad86"
FILES = [("vae", VAE), ("text_encoders", CLIP), ("diffusion_models", UNET)]


def fetch():
    from huggingface_hub import hf_hub_download

    wanted = [
        (os.environ["HF_MODEL_REPO"], BRANCH, f"models/{kind}/{name}", kind, name)
        for kind, name in FILES
    ]
    wanted.append((LORA_REPO, LORA_REVISION, LORA, "loras", LORA))
    for repo, revision, path, kind, name in wanted:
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
        shutil.move(got, dest)
        print(f"stream-qwen: fetched {name}", flush=True)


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
        fetch()
        (model,) = nodes.UNETLoader().load_unet(UNET, "default")
        (model,) = nodes.LoraLoaderModelOnly().load_lora_model_only(model, LORA, 1.0)
        (clip,) = nodes.CLIPLoader().load_clip(CLIP, "qwen_image")
        (vae,) = nodes.VAELoader().load_vae(VAE)
        return (model, clip, vae)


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


class StreamTrueColor:
    """整张都换的时候，照着“什么都别改”那一张，把千问弄艳的颜色还原回来。"""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {"old": ("IMAGE",), "same": ("IMAGE",), "new": ("IMAGE",)}
        }

    RETURN_TYPES = ("IMAGE",)
    FUNCTION = "restore"
    CATEGORY = "stream"

    def restore(self, old, same, new):
        return (
            tensor(recolored(*(x[0].cpu().numpy() for x in (old, new, same)))),
        )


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
    "StreamKeepChanged": StreamKeepChanged,
    "StreamTrueColor": StreamTrueColor,
    "StreamCloser": StreamCloser,
    "StreamPutBack": StreamPutBack,
}
print("stream-qwen: ready", flush=True)
