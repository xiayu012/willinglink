"""画图机器上我们自己的节点。用到的模型机器上没有就现下，一个节点装一套。
ComfyUI 自带的加载节点在交单时就查文件在不在，没下过的机器会当场退单，所以要自己包一层。

- StreamZImage：写实新图打底稿的 Z-Image Turbo。
- StreamT5Gemma：动漫新图读字用的 T5Gemma 加转接器，替掉画图模型自带的那个只认标签的读字模型。
FireRed、Klein 和改图用的几个节点 jimmy 2026-12-27 说彻底不用，都删了。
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

from .t5gemma_adapter import LLMToSDXLAdapter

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
    """平时一个都不用下（已经铺在机器上）；机器上没有才下，几个文件一起下。"""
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


class StreamZImage:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}

    RETURN_TYPES = ("MODEL", "CLIP", "VAE")
    FUNCTION = "load"
    CATEGORY = "stream"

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


NODE_CLASS_MAPPINGS = {
    "StreamZImage": StreamZImage,
    "StreamT5Gemma": StreamT5Gemma,
}
print("stream-edit: ready", flush=True)
