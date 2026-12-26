# stream-comfy：老板的 ComfyUI 工作流，按需出图

- 镜像只有 ComfyUI 和节点包（`packs.txt`），GitHub Actions 免费构建，推到 `ghcr.io/xiayu012/stream-comfy`（`.github/workflows/stream-comfy-image.yml`）。
- 模型首选 RunPod 模型缓存：放在老板的 Hugging Face 私有仓库（端点设 `HF_MODEL_REPO` 和读权限的 `HF_TOKEN`，并在端点的 Model 里选这个仓库），RunPod 提前铺到显卡机器的本地盘，开机直接读。退路是网络卷（和 `comfy-library` 云盘同样布局）。开机时 `link-models.sh` 接进 ComfyUI。
- `edit-node/` 里是我们自己的节点（jimmy 2026-12-26 22:03 换上，替掉 FireRed 和 Klein）：写实打底稿用 Z-Image Turbo（约 21GB，Apache 2.0）；动漫读字用 T5Gemma（约 11GB，Gemma 条款）加转接器（1.4GB，MIT）。这两套现在每次开机从官方仓库现下，端点的盘留 60GB：私有仓库满了，传不进去。新的定下来以后，删掉 FireRed、Klein 腾地方，再搬进私有仓库主分支，由 RunPod 提前铺好。FireRed、Klein 的文件和节点还留着，只为重做 v26.2 的旧作品；`qwen` 分支里的读字模型和 VAE 是 FireRed 现下时用的。`Dockerfile` 只在跑稳的旧镜像上加这一层，底子在 `Dockerfile.base`。
- 画一张新图怎么走（流程 v26.3）：写实先由 Z-Image 照整句话打底稿，他的工作流再照底稿重画、精修，力度 0.45。动漫不打底稿：他的画图模型从头画，头一段采样的正反提示词由 `StreamT5Gemma` 读，收尾那段照旧用自带的读字模型。
- 改一次图怎么走（jimmy 2026-12-26 21:54 要求回到圈一块）：Luna 圈出一块、写几个标签，他的画图模型只重画那一块。接法在库里 `stream.comfy_workflow.recipe.spot.parts`。换颜色那一段原来的 ControlNet 描边去掉了，力度 0.85；重画整个框和换掉东西用的 `LCSDXLAnyPaint` 要靠 ControlNet 的补画模式才跑得起来，是那个节点自带的，留着。
- 换了仓库里的模型文件以后，必须去 RunPod 控制台改端点的 Model：它存的时候会钉死在当时那个版本（`仓库名:提交号`），仓库更新了它不跟。把冒号后面换成新的提交号再存，机器约 3 分钟铺好（2026-12-26 实测，约 80GB）。没改的话画图照常，只是每次开机现下，冷开机多约 20 秒。
- 端点设置：FlashBoot 开；显卡 4090 优先，没有退到普通 24G 卡；常开 0 台；画完不多留。
- 工作流不进仓库。转成 API 格式以后存在网站数据库 `stream.comfy_workflow`，每一单由网站按这张作品的制作方法（提示词、种子、尺寸）填好再交过来（`lib/stream/comfy`）。
- RunPod 那边：Serverless 端点，0 个常开 worker，画完不多留（idle timeout 最短），网络卷挂在同一个机房。
