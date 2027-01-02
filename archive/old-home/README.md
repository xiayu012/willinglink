# 老首页（只存着，不用）

jimmy 2027-01-02：老首页“只是一个文件代码放在那里，不要有一个路径，不要有一个耦合”。
这里的文件都带 `.txt`：没有网址，没有代码引用它们，不进构建。

- `photo-home.tsx.txt` / `photo-home.module.css.txt`：2026-12-30 改成搜索引擎之前的首页。
- `catalog-and-popups.tsx.txt`、`old-catalog.tsx.txt`、`manifest-home.tsx.txt`：之后还能用 `?old=1` 铺出来的功能目录，以及没人打开的步骤浮窗。

现在的功能页（`/#xxx-preview`）在 `app/feature-panels.tsx`，打开时才画。
