"""画图机器上我们自己的节点。用到的模型机器上没有就现下，一个节点装一套。
FireRed、Klein 铺在老板 Hugging Face 私有仓库里，开机就有。Z-Image、T5Gemma 现在每次开机从官方仓库现下：
私有仓库满了（2026-12-26 传不进去）。等 FireRed、Klein 删掉腾出地方，再搬进去省这几十秒。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。

现在用的（jimmy 2026-12-26 22:03）：
- StreamZImage：写实新图打底稿的 Z-Image Turbo。
- StreamT5Gemma：动漫新图读字用的 T5Gemma 加转接器，替掉画图模型自带的那个只认标签的读字模型。
只为重做 v26.2 的旧作品留着：StreamFireRed、StreamKlein。改图那三个（StreamKeepChanged、StreamCloser、
StreamPutBack）已经没有流程用了，等 jimmy 说新的满意再删。
"""

import gc
import os
import re
import shutil
from concurrent.futures import ThreadPoolExecutor

import comfy.model_management as memory
import folder_paths
import nodes
import torch
from safetensors.torch import load_file
from transformers import AutoTokenizer, T5GemmaEncoderModel

from .changed import closer, keep_changed, put_back
from .t5gemma_adapter import LLMToSDXLAdapter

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


# Z-Image Turbo（阿里，Apache 2.0），约 21GB
Z_REPO = "Comfy-Org/z_image_turbo"
Z_REVISION = "6fc90a3b1b653e935a0d175e260736de25b84df5"
Z = "z_image_turbo_bf16.safetensors"
Z_CLIP = "qwen_3_4b.safetensors"
Z_VAE = "z_image_ae.safetensors"


def z_files():
    return [
        (Z_REPO, Z_REVISION, f"split_files/{kind}/{path}", kind, name)
        for kind, path, name in (
            ("diffusion_models", Z, Z),
            ("text_encoders", Z_CLIP, Z_CLIP),
            ("vae", "ae.safetensors", Z_VAE),
        )
    ]


# T5Gemma（谷歌，Gemma 条款，jimmy 本人 2026-12-26 在 Hugging Face 上点了同意），约 11GB，只用读字的那一半
T5 = "t5gemma-2b-2b-ul2"
T5_REVISION = "f7593b977d03307f371ad1e45d23a4ef83321435"
T5_FILES = (
    "config.json",
    "model.safetensors.index.json",
    "model-00001-of-00003.safetensors",
    "model-00002-of-00003.safetensors",
    "model-00003-of-00003.safetensors",
    "special_tokens_map.json",
    "tokenizer.json",
    "tokenizer.model",
    "tokenizer_config.json",
)
# 转接器（MIT），1.4GB
ADAPTER = "rw_t5g_adapter_101k.safetensors"
# 转接器就是按这个长度训练的，不能改
T5_LENGTH = 512


def t5_files():
    return [(f"google/{T5}", T5_REVISION, name, T5, name) for name in T5_FILES] + [
        (
            "Minthy/Rouwei-T5Gemma-adapter_v0.2",
            "f81f6ffa1c9bf358b0ba7b3e7a541b0e5388ff13",
            ADAPTER,
            "llm_adapters",
            ADAPTER,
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


class StreamZImage(StreamFireRed):
    def load(self):
        fetch(z_files())
        (model,) = nodes.UNETLoader().load_unet(Z, "default")
        (clip,) = nodes.CLIPLoader().load_clip(Z_CLIP, "lumina2")
        (vae,) = nodes.VAELoader().load_vae(Z_VAE)
        return (model, clip, vae)


def plain(text):
    """转接器不认加重的写法，“(night:1.25)” 只留 night"""
    return re.sub(r"\(([^()]+):[\d.]+\)", r"\1", text)


class StreamT5Gemma:
    """把提示词读成 SDXL 听得懂的样子。读完就从显卡上撤下来，把地方让给画图模型。"""

    @classmethod
    def INPUT_TYPES(cls):
        words = ("STRING", {"forceInput": True})
        return {"required": {"positive": words, "negative": words}}

    RETURN_TYPES = ("CONDITIONING", "CONDITIONING")
    RETURN_NAMES = ("positive", "negative")
    FUNCTION = "read"
    CATEGORY = "stream"

    def read(self, positive, negative):
        fetch(t5_files())
        device = memory.get_torch_device()
        memory.free_memory(8 * 1024**3, device)
        home = os.path.join(folder_paths.models_dir, T5)
        tokenizer = AutoTokenizer.from_pretrained(home)
        reader = T5GemmaEncoderModel.from_pretrained(
            home, torch_dtype=torch.bfloat16, is_encoder_decoder=False
        )
        reader.eval().to(device)
        adapter = LLMToSDXLAdapter(llm_dim=2304)
        adapter.load_state_dict(
            load_file(os.path.join(folder_paths.models_dir, "llm_adapters", ADAPTER))
        )
        adapter.eval().to(device)

        def one(text):
            tokens = tokenizer(
                plain(text) + tokenizer.eos_token,
                return_tensors="pt",
                padding="max_length",
                max_length=T5_LENGTH,
                truncation=True,
            ).to(device)
            with torch.no_grad():
                states = reader(
                    input_ids=tokens.input_ids, attention_mask=tokens.attention_mask
                ).last_hidden_state.float()
                words, pooled = adapter(states, attention_mask=tokens.attention_mask)
            size = {
                "width": 1024,
                "height": 1024,
                "target_width": 1024,
                "target_height": 1024,
                "crop_w": 0,
                "crop_h": 0,
            }
            return [[words.cpu(), {"pooled_output": pooled.cpu(), **size}]]

        try:
            return (one(positive), one(negative))
        finally:
            del reader, adapter
            gc.collect()
            memory.soft_empty_cache()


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
    "StreamZImage": StreamZImage,
    "StreamT5Gemma": StreamT5Gemma,
    "StreamKeepChanged": StreamKeepChanged,
    "StreamCloser": StreamCloser,
    "StreamPutBack": StreamPutBack,
}
print("stream-edit: ready", flush=True)
