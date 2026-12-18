# stream-comfy：老板的 ComfyUI 工作流，按需出图

- 镜像只有 ComfyUI 和节点包（`packs.txt`），GitHub Actions 免费构建，推到 `ghcr.io/xiayu012/stream-comfy`（`.github/workflows/stream-comfy-image.yml`）。
- 模型在 RunPod 的网络卷里，和老板的 `comfy-library` 云盘同样的布局，开机时 `link-models.sh` 接进 ComfyUI。
- 工作流不进仓库。转成 API 格式以后存在网站数据库 `stream.comfy_workflow`，每一单由网站按这张作品的制作方法（提示词、种子、尺寸）填好再交过来（`lib/stream/comfy`）。
- RunPod 那边：Serverless 端点，0 个常开 worker，画完不多留（idle timeout 最短），网络卷挂在同一个机房。

还没做的（要开机器，等老板点头）：建机房云盘、把模型复制过去、把工作流转成 API 格式、建端点、试跑。
