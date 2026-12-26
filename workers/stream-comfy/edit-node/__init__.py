"""打底稿和改图用的模型：写实 FireRed-Image-Edit-1.1（约 30GB），动漫 FLUX.3 Image Klein（约 11GB），一个节点装一套。

两套都放在老板 Hugging Face 私有仓库的主分支，RunPod 提前铺到显卡机器上，开机时 link-models.sh 接好，直接读。
铺着旧版本的机器上没有这些文件，才在用到时现下。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。
"""

import os
import shutil
from concurrent.futures import ThreadPoolExecutor

import folder_paths
import nodes
import torch

from .changed import closer, keep_changed, put_back

# FireRed（小红书在 Qwen-Image-Edit 底子上做的，Apache 2.0；jimmy 2026-12-26 选定）。
# 主模型官方只放了 41GB 的全精度和压得很小的 GGUF，24G 卡用别人从官方转好的 fp8（21GB）。都钉死版本。
FIRE = "FireRed-Image-Edit-1.1_fp8mixed_comfy.safetensors"
FIRE_LORA = "FireRed-Image-Edit-1.1-Lightning-8steps-v1.2.safetensors"
# 读字的模型和 VAE 沿用底子那一套，在老板私有仓库的 qwen 分支里。FireRed 离了它们跑不了，别删
BRANCH = "qwen"
CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
VAE = "qwen_image_vae.safetensors"


def mine(kind, name):
    """老板私有仓库 qwen 分支里的文件"""
    path = f"models/{kind}/{name}"
    return (os.environ["HF_MODEL_REPO"], BRANCH, path, kind, name)


def fire_files():
    return [
        mine("vae", VAE),
        mine("text_encoders", CLIP),
        (
            "cocorang/FireRed-Image-Edit-1.1-FP8_And_BF16",
            "587fe19ea1965d3dbfca831f90c8f6c674e302bc",
            FIRE,
            "diffusion_models",
            FIRE,
        ),
        (
            "FireRedTeam/FireRed-Image-Edit-1.1-ComfyUI",
            "8625b60ec52d4fa0d128d8a6ebc8adba296f8592",
            FIRE_LORA,
            "loras",
            FIRE_LORA,
        ),
    ]


# FLUX.3 Image Klein（动漫用，jimmy 2026-12-26 选定）。许可要老板本人在 Hugging Face 上点同意才下得到；
# 年收入 500 万美元以下可以商用，条件是出图有过滤或审查（我们画前听一遍、画后看一遍）。八位压缩版，一共约 11GB。
KLEIN_REPO = "black-forest-labs/flux-3-image-klein-comfy"
KLEIN_REVISION = "09192d1abae1e57e1a2fcbc5b701cd1d9e2abd51"
KLEIN = "flux3-image-klein-int8-convrot.safetensors"
KLEIN_CLIP = "qwen3vl_4b_int8_convrot.safetensors"
KLEIN_VAE = "flux2-vae.safetensors"


def klein_files():
    return [
        (KLEIN_REPO, KLEIN_REVISION, f"{kind}/{name}", kind, name)
        for kind, name in (
            ("diffusion_models", KLEIN),
            ("text_encoders", KLEIN_CLIP),
            ("vae", KLEIN_VAE),
        )
    ]


def fetch(wanted):
    """平时一个都不用下（已经铺在机器上）；机器上还是旧版本时才下，几个文件一起下。"""
    from huggingface_hub import hf_hub_download

    def one(file):
        repo, revision, path, kind, name = file
        dest = os.path.join(folder_paths.models_dir, kind, name)
        if os.path.exists(dest):
            print(f"stream-edit: {name} is already on the machine", flush=True)
            return
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        # 先下到旁边再挪过去：下到一半断了，不会留下一个残的当成好的
        got = hf_hub_download(
            repo,
            path,
            revision=revision,
            local_dir=os.path.join(folder_paths.models_dir, ".edit-download"),
        )
        shutil.move(got, dest)
        print(f"stream-edit: fetched {name}", flush=True)

    with ThreadPoolExecutor(len(wanted)) as pool:
        list(pool.map(one, wanted))


def tensor(x):
    return torch.from_numpy(x).float().unsqueeze(0)


class StreamFireRed:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}

    RETURN_TYPES = ("MODEL", "CLIP", "VAE")
    FUNCTION = "load"
    CATEGORY = "stream"

    def load(self):
        fetch(fire_files())
        (model,) = nodes.UNETLoader().load_unet(FIRE, "default")
        (model,) = nodes.LoraLoaderModelOnly().load_lora_model_only(
            model, FIRE_LORA, 1.0
        )
        (clip,) = nodes.CLIPLoader().load_clip(CLIP, "qwen_image")
        (vae,) = nodes.VAELoader().load_vae(VAE)
        return (model, clip, vae)


class StreamKlein(StreamFireRed):
    def load(self):
        fetch(klein_files())
        (model,) = nodes.UNETLoader().load_unet(KLEIN, "default")
        (clip,) = nodes.CLIPLoader().load_clip(KLEIN_CLIP, "flux3")
        (vae,) = nodes.VAELoader().load_vae(KLEIN_VAE)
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
    "StreamFireRed": StreamFireRed,
    "StreamKlein": StreamKlein,
    "StreamKeepChanged": StreamKeepChanged,
    "StreamCloser": StreamCloser,
    "StreamPutBack": StreamPutBack,
}
print("stream-edit: ready", flush=True)
