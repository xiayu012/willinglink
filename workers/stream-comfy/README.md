# stream-comfy：老板的 ComfyUI 工作流，按需出图

- 镜像只有 ComfyUI 和节点包（`packs.txt`），GitHub Actions 免费构建，推到 `ghcr.io/xiayu012/stream-comfy`（`.github/workflows/stream-comfy-image.yml`）。
- 模型首选 RunPod 模型缓存：放在老板的 Hugging Face 私有仓库（端点设 `HF_MODEL_REPO` 和读权限的 `HF_TOKEN`，并在端点的 Model 里选这个仓库），RunPod 提前铺到显卡机器的本地盘，开机直接读。退路是网络卷（和 `comfy-library` 云盘同样布局）。开机时 `link-models.sh` 接进 ComfyUI。
- 打底稿和改图用的模型（`edit-node/`，jimmy 2026-12-26 选定）：写实 FireRed-Image-Edit-1.1（约 30GB），动漫 FLUX.3 Image Klein（约 11GB）。和别的模型一起放在私有仓库主分支，由 RunPod 提前铺好，开机不用下。机器上还是旧版本时，节点会自己现下，所以端点的盘留 60GB。`qwen` 分支里的读字模型和 VAE 是现下时用的，别删。`Dockerfile` 只在跑稳的旧镜像上加这一层，底子在 `Dockerfile.base`。
- 画一张新图怎么走（2026-12-26）：打底稿的模型先照整句话画出谁在做什么、怎么摆，他的工作流再照底稿重画、精修。写实力度 0.45；动漫 0.6，加 ControlNet tile 锁住形状。
- 改一次图怎么走（2026-12-26 jimmy 定的六成）：拿上一张的小图，打底稿的模型（写实 FireRed，动漫 Klein）照他的话改（用 FireRed 时要用 `ReferenceLatent` 按原尺寸把旧图交给它，不要让 `TextEncodeQwenImageEditPlus` 自己缩：那样整张会挪几个像素，脸也跟着变）；`StreamKeepChanged` 比出真变了的那块，别处像素不动；`StreamCloser` 裁出那块放大；他工作流自己的画图模型六成力度重画，ControlNet tile 0.6 锁住形状（不锁会多画一个小孩、画出两个狗头）；`StreamPutBack` 贴回去。换光、积雪这类整张都变的只走打底稿的模型，不重画：整张重画会把人画成猫。接法和力度在库里 `stream.comfy_workflow.recipe.spot.edit`，力度是 `part.@own.inputs.denoise`。
- 换了仓库里的模型文件以后，必须去 RunPod 控制台改端点的 Model：它存的时候会钉死在当时那个版本（`仓库名:提交号`），仓库更新了它不跟。把冒号后面换成新的提交号再存，机器约 3 分钟铺好（2026-12-26 实测，约 80GB）。没改的话画图照常，只是每次开机现下，冷开机多约 20 秒。
- 端点设置：FlashBoot 开；显卡 4090 优先，没有退到普通 24G 卡；常开 0 台；画完不多留。
- 工作流不进仓库。转成 API 格式以后存在网站数据库 `stream.comfy_workflow`，每一单由网站按这张作品的制作方法（提示词、种子、尺寸）填好再交过来（`lib/stream/comfy`）。
- RunPod 那边：Serverless 端点，0 个常开 worker，画完不多留（idle timeout 最短），网络卷挂在同一个机房。
