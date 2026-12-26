# stream-comfy：老板的 ComfyUI 工作流，按需出图

- 镜像只有 ComfyUI 和节点包（`packs.txt`），GitHub Actions 免费构建，推到 `ghcr.io/xiayu012/stream-comfy`（`.github/workflows/stream-comfy-image.yml`）。
- 模型首选 RunPod 模型缓存：放在老板的 Hugging Face 私有仓库（端点设 `HF_MODEL_REPO` 和读权限的 `HF_TOKEN`，并在端点的 Model 里选这个仓库），RunPod 提前铺到显卡机器的本地盘，开机直接读。退路是网络卷（和 `comfy-library` 云盘同样布局）。开机时 `link-models.sh` 接进 ComfyUI。
- 改图用的 FireRed-Image-Edit-1.1（`qwen-node/` 的 `StreamFireRed`，jimmy 2026-12-26 用它换掉千问 2511；它是在千问底子上做的，读字的模型和 VAE 共用）：约 30GB，读字的模型和 VAE 在同一个仓库的 `qwen` 分支，主模型和加速包从公开仓库钉死版本下。机器一关盘就清空，所以每次开机第一次改图都要下（几个文件一起下），画新图不受影响；所以端点的盘要 60GB。`Dockerfile` 只在跑稳的旧镜像上加这一层，底子在 `Dockerfile.base`。
- 改一次图怎么走（2026-12-26 jimmy 定的六成）：拿上一张的小图，FireRed 照他的话改（要用 `ReferenceLatent` 按原尺寸把旧图交给它，不要让 `TextEncodeQwenImageEditPlus` 自己缩：那样整张会挪几个像素，脸也跟着变）；`StreamKeepChanged` 比出真变了的那块，别处像素不动；`StreamCloser` 裁出那块放大；他工作流自己的画图模型六成力度重画，ControlNet tile 0.6 锁住形状（不锁会多画一个小孩、画出两个狗头）；`StreamPutBack` 贴回去。换光、积雪这类整张都变的只走 FireRed，不重画：整张重画会把人画成猫。接法和力度在库里 `stream.comfy_workflow.recipe.spot.edit`，力度是 `part.@own.inputs.denoise`。退回千问：把 `stream.comfy_workflow` 里 `backup-qwen-edit` 那份的 `recipe.edit` 写回两条流程的 `recipe.spot.edit`，`StreamQwen` 节点还留在镜像里。
- 端点设置：FlashBoot 开；显卡 4090 优先，没有退到普通 24G 卡；常开 0 台；画完不多留。
- 工作流不进仓库。转成 API 格式以后存在网站数据库 `stream.comfy_workflow`，每一单由网站按这张作品的制作方法（提示词、种子、尺寸）填好再交过来（`lib/stream/comfy`）。
- RunPod 那边：Serverless 端点，0 个常开 worker，画完不多留（idle timeout 最短），网络卷挂在同一个机房。

还没做的（要开机器，等老板点头）：把工作流开着的模型从云盘传到 Hugging Face 私有仓库、把工作流转成 API 格式、建端点、试跑。
