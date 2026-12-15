# 信息流自己的出图服务（RunPod Serverless，按秒计费，没请求时缩到 0）。
#
# 为什么自己跑：网关接口只收「一句提示词 + 一个整数种子」，光线、氛围、「电影感」这些说不出名字的结构
# 藏在模型里面碰不到。自己跑开源的 FLUX.2 Klein 4B，就能直接操作出图过程本身的两样东西：
#   - 初始噪声：一张图从哪片随机噪声长出来。几份噪声按权重混合 = 两张图「之间」的那张。
#   - 提示词向量：文字进模型后变成的那串数字。几句话的向量按权重混合 = 介于两种描述之间的意思。
#
# 输入只记「怎么算出来的」，不存大张量：
#   noise: [{seed, w}]   每份噪声由种子在 CPU 上确定地生成，加权求和后按 sqrt(Σw²) 归一（独立高斯混合仍是标准高斯）。
#   text:  [{prompt, w}] 每句话编码成向量，按 w/Σw 加权平均。
# 同样的输入永远得到同一张图，所以作品库里存这几行就等于无损存下了整个生产过程。
#
# 请求：{"input": {"noise": [...], "text": [...], "width": 576, "height": 1024, "steps": 4}}
# 返回：{"image": "<webp base64>", "ms": 出图毫秒}
# 一组：{"input": {"batch": [{"noise": [...], "text": [...]}, ...], "width": ..., ...}}
# 返回：{"images": ["<webp base64>", ...], "ms": ...}，顺序同输入
# 带来料图：{"input": {"refs": ["<base64>", 最多 2 张], "noise": [...], "text": [...], ...}}
#   把赞过的图原样当来料喂给模型（老板 2026-12-15 同意的第二阶段），不分析、不打标签。返回同单张。

import base64
import io
import math
import os
import time
from collections import OrderedDict

import runpod
import torch
from diffusers import Flux2KleinPipeline

MODEL = os.environ.get("STREAM_MODEL", "black-forest-labs/FLUX.2-klein-4B")
DEVICE = "cuda"
DTYPE = torch.bfloat16

# 不看画出来的图（老板 2026-12-14：“彻底不对生成出来的结果做第二步解析”）。
# 推荐只比出图过程本身（原料记录），所以默认不加载图像特征模型；
# 只有显式设了 STREAM_CLIP_ON=1 才开（留着做对照实验用）。
CLIP_MODEL = os.environ.get("STREAM_CLIP", "openai/clip-vit-base-patch16")
clip = None
clip_proc = None
if os.environ.get("STREAM_CLIP_ON") == "1":
    try:
        from transformers import CLIPModel, CLIPProcessor

        clip = CLIPModel.from_pretrained(CLIP_MODEL, torch_dtype=torch.float16).to(DEVICE).eval()
        clip_proc = CLIPProcessor.from_pretrained(CLIP_MODEL)
    except Exception as error:  # noqa: BLE001
        print("clip unavailable:", error)
        clip = None
        clip_proc = None


def image_embedding(image):
    if clip is None:
        return None
    # 特征只是附带的：算不出来也照样交图，不能让整张图失败（2026-12-14 出过事）。
    try:
        with torch.no_grad():
            inputs = clip_proc(images=image, return_tensors="pt").to(DEVICE)
            # 新版 transformers 的 get_image_features 返回的是对象不是张量，
            # 直接走视觉塔 + 投影层，各版本都一样。
            vision = clip.vision_model(pixel_values=inputs["pixel_values"].half())
            feats = clip.visual_projection(vision.pooler_output)
            feats = torch.nn.functional.normalize(feats.float(), dim=-1)[0]
        return [round(float(x), 4) for x in feats.cpu().tolist()]
    except Exception as error:  # noqa: BLE001
        print("embedding failed:", error)
        return None


pipe = Flux2KleinPipeline.from_pretrained(MODEL, torch_dtype=DTYPE).to(DEVICE)
pipe.set_progress_bar_config(disable=True)
LATENT_CHANNELS = pipe.transformer.config.in_channels

_embeds: "OrderedDict[str, torch.Tensor]" = OrderedDict()


def embed(prompt: str) -> torch.Tensor:
    """一句话的提示词向量（常用的句子留在显存里，不重复编码）。"""
    hit = _embeds.get(prompt)
    if hit is not None:
        _embeds.move_to_end(prompt)
        return hit
    with torch.no_grad():
        out = pipe.encode_prompt(prompt=prompt, device=DEVICE)
    vec = out[0] if isinstance(out, tuple) else out
    _embeds[prompt] = vec
    if len(_embeds) > 256:
        _embeds.popitem(last=False)
    return vec


def mixed_text(parts):
    total = sum(max(0.0, float(p["w"])) for p in parts)
    if total <= 0:
        raise ValueError("text weights must be positive")
    acc = None
    for p in parts:
        w = max(0.0, float(p["w"])) / total
        if w == 0:
            continue
        v = embed(str(p["prompt"])).float() * w
        acc = v if acc is None else acc + v
    return acc.to(DTYPE)


def mixed_noise(parts, width: int, height: int):
    shape = (1, LATENT_CHANNELS, height // 16, width // 16)
    acc = torch.zeros(shape, dtype=torch.float32)
    norm = 0.0
    for p in parts:
        w = float(p["w"])
        if w == 0:
            continue
        g = torch.Generator("cpu").manual_seed(int(p["seed"]) % (2**63))
        acc += w * torch.randn(shape, generator=g, dtype=torch.float32)
        norm += w * w
    if norm <= 0:
        raise ValueError("noise weights must not all be zero")
    return (acc / math.sqrt(norm)).to(DEVICE, DTYPE)


def encode_webp(image) -> str:
    buf = io.BytesIO()
    image.save(buf, format="WEBP", quality=78)
    return base64.b64encode(buf.getvalue()).decode()


def render_refs(item, width: int, height: int, steps: int):
    """拿最多两张已经画好的图当来料画一张新的（老板 2026-12-15 同意的第二阶段）。"""
    from PIL import Image

    refs = [
        Image.open(io.BytesIO(base64.b64decode(r))).convert("RGB")
        for r in item["refs"][:2]
    ]
    with torch.no_grad():
        return pipe(
            image=refs,
            prompt=None,
            prompt_embeds=mixed_text(item["text"]),
            latents=mixed_noise(item["noise"], width, height),
            width=width,
            height=height,
            num_inference_steps=steps,
            guidance_scale=1.0,
        ).images[0]


def render_batch(items, width: int, height: int, steps: int):
    """几张一起画（老板 2026-12-14 同意的省钱：摊掉每次投递和开机的固定开销）。
    先试一次真正并排画（提示词向量和噪声在第 0 维拼起来）；形状对不上就退回一张张画。
    每张仍然只由它自己的种子和描述决定，跟单独画出来是同一张图。"""
    # 带来料图的不能和别的并排画（每张的来料不一样），单独画，顺序照旧。
    if any(it.get("refs") for it in items):
        return [
            render_refs(it, width, height, steps)
            if it.get("refs")
            else render_batch([it], width, height, steps)[0]
            for it in items
        ]
    with torch.no_grad():
        embeds = [mixed_text(it["text"]) for it in items]
        latents = [mixed_noise(it["noise"], width, height) for it in items]
        try:
            if len({tuple(e.shape) for e in embeds}) != 1:
                raise ValueError("prompt embeds differ in shape")
            return pipe(
                prompt=None,
                prompt_embeds=torch.cat(embeds, dim=0),
                latents=torch.cat(latents, dim=0),
                width=width,
                height=height,
                num_inference_steps=steps,
                guidance_scale=1.0,
            ).images
        except Exception as error:  # noqa: BLE001
            print("batched call failed, one by one:", error)
            out = []
            for e, l in zip(embeds, latents):
                out.append(
                    pipe(
                        prompt=None,
                        prompt_embeds=e,
                        latents=l,
                        width=width,
                        height=height,
                        num_inference_steps=steps,
                        guidance_scale=1.0,
                    ).images[0]
                )
            return out


_proj = {}


def project(vec: torch.Tensor, k: int = 256) -> list:
    """把一个提示词向量（对序列取平均后）用固定的随机投影压到 k 维，只用来比方向、比远近。"""
    d = vec.shape[-1]
    m = _proj.get(d)
    if m is None:
        g = torch.Generator("cpu").manual_seed(7)
        m = (torch.randn(d, k, generator=g) / math.sqrt(k)).to(DEVICE)
        _proj[d] = m
    return [round(float(x), 5) for x in (vec.float() @ m).cpu().tolist()]


def embed_texts(texts):
    """给找槽位用：每句话进同一个文本编码器（工厂画图时用的那个），对序列取平均，再投影。
    不画图、不看图，只看文字在模型里变成的那串数字。"""
    out = []
    with torch.no_grad():
        for t in texts:
            v = embed(str(t))
            out.append(project(v.reshape(-1, v.shape[-1]).float().mean(dim=0)))
    return out


def listen(messages, limit: int) -> str:
    """场记板用：画图模型自带的文字模型（Qwen3-4B，平时只拿它读提示词）听懂人说的一句话，回一段文字。
    和画图用的是同一份权重，不多占显存；每次都取最可能的字，同样的话永远得到同样的答案。"""
    text = pipe.tokenizer.apply_chat_template(
        [{"role": str(m["role"]), "content": str(m["content"])} for m in messages],
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,
    )
    inputs = pipe.tokenizer(text, return_tensors="pt").to(DEVICE)
    with torch.no_grad():
        out = pipe.text_encoder.generate(
            **inputs,
            max_new_tokens=limit,
            do_sample=False,
            temperature=None,
            top_p=None,
            top_k=None,
        )
    return pipe.tokenizer.decode(
        out[0][inputs["input_ids"].shape[1] :], skip_special_tokens=True
    ).strip()


def handler(job):
    inp = job["input"]
    if inp.get("listen"):
        begun = time.time()
        said = listen(inp["listen"][:40], min(600, int(inp.get("limit", 400))))
        return {"text": said, "ms": int((time.time() - begun) * 1000)}
    # 找槽位用：几句文字 → 它们在文本编码器里的向量（投影到 256 维）。
    if inp.get("embed_texts"):
        texts = inp["embed_texts"][:512]
        return {"vectors": embed_texts(texts)}
    # 只算特征：给一张已经画好的图（base64 webp），回它的特征向量。
    if inp.get("embed_image"):
        from PIL import Image

        image = Image.open(io.BytesIO(base64.b64decode(inp["embed_image"]))).convert("RGB")
        return {"embedding": image_embedding(image)}
    width = int(inp.get("width", 720))
    height = int(inp.get("height", 1280))
    steps = int(inp.get("steps", 4))
    started = time.time()
    # 一组：{"batch": [{noise, text}, ...]} → {"images": [...]}，顺序同输入。
    if inp.get("batch"):
        images = render_batch(inp["batch"][:8], width, height, steps)
        return {
            "images": [encode_webp(im) for im in images],
            # 每张真正用上了几张来料图；网站拿它核对，没用上的不收（旧版程序会悄悄忽略来料图）。
            "refs": [len((it.get("refs") or [])[:2]) for it in inp["batch"][:8]],
            "ms": int((time.time() - started) * 1000),
        }
    image = (
        render_refs(inp, width, height, steps)
        if inp.get("refs")
        else render_batch([inp], width, height, steps)[0]
    )
    return {
        "image": encode_webp(image),
        "refs": [len((inp.get("refs") or [])[:2])],
        "embedding": image_embedding(image),
        "ms": int((time.time() - started) * 1000),
    }


runpod.serverless.start({"handler": handler})
