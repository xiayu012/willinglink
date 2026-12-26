"""千问每次都把整张重画一遍，别处会带一点点走样，连改几次就看得出来。
这里比出它真正改了哪些地方，只留那些，别处用回上一张，一个像素不动。

不用给框：听话的模型看不见图，框是猜的，猜偏了白大衣就贴不回来（2026-12-26 线上试出来的）。
同一天量过：真改的地方和走样差几百倍（黑猫变橘猫 5809 对 12），分得很开。
"""

import numpy as np
from scipy import ndimage

FAINT = 0.05
CLEAR = 0.10
STRONG = 0.25


def changed(old, new):
    """两张同样大小的图（高、宽、3，0 到 1），回一张 0 到 1 的蒙版；看不出改了哪一块就回 None。"""
    soft = lambda x: ndimage.gaussian_filter(x, (4, 4, 0))
    gap = np.abs(soft(new) - soft(old)).max(axis=2)
    lab, n = ndimage.label(gap > CLEAR)
    if n == 0:
        return None
    ids = np.arange(1, n + 1)
    peak = ndimage.maximum(gap, lab, ids)
    size = ndimage.sum(gap - CLEAR, lab, ids)
    good = peak > STRONG
    if not good.any():
        return None
    # 小零碎不要；一次加三只鸟，三只差不多大，都留
    keep = ids[good & (size >= 0.15 * size[good].max())]
    mask = np.isin(lab, keep)
    # 黑猫蹲在暗处，头那一截差得不明显：改动四周的淡变化一起带上
    faint, _ = ndimage.label(gap > FAINT)
    boxes = ndimage.find_objects(lab)
    for i in keep:
        rows, cols = boxes[i - 1]
        near = (
            slice(max(0, rows.start - 60), rows.stop + 60),
            slice(max(0, cols.start - 40), cols.stop + 40),
        )
        touching = np.unique(faint[near][mask[near]])
        mask[near] |= np.isin(faint[near], touching[touching > 0])
    mask = ndimage.binary_fill_holes(ndimage.binary_dilation(mask, iterations=20))
    return np.clip(ndimage.gaussian_filter(mask.astype(np.float32), 8), 0, 1)


def keep_changed(old, new):
    mask = changed(old, new)
    if mask is None:
        return new
    mask = mask[..., None]
    return old * (1 - mask) + new * mask
