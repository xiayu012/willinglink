/** 选项的图在浏览器里缩到 1200 像素、四百多 KB 以内：六张和表单一起一次交得完，业主在手机上打开也快。重画一遍也去掉了照片里的位置信息。 */
export async function shrink(file: File): Promise<{ data: string; mime: string }> {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  for (const [side, quality] of [[1200, 0.82], [1200, 0.6], [900, 0.6], [700, 0.5]]) {
    const scale = Math.min(1, side / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const g = canvas.getContext("2d");
    if (!g) break;
    // 透明底的图转成 JPEG 会变黑，先铺白。
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "";
    if (data && data.length < 560_000) return { data, mime: "image/jpeg" };
  }
  throw new Error("picture");
}
