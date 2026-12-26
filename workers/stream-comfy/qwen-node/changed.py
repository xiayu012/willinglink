"""千问每次都把整张重画一遍，别处会带一点点走样，连改几次就看得出来。
这里比出它真正改了哪些地方，只留那些，别处用回上一张，一个像素不动。

不用给框：听话的模型看不见图，框是猜的，猜偏了白大衣就贴不回来（2026-12-26 线上试出来的）。

夜里的图上，千问每次都把整张的颜色弄艳一截，满树红叶都算“变了”，接连改几次越来越艳
（2026-12-26 线上连改八次试出来的）。这一截对整张是同一个变法，所以先算出它、还原回去，再比。
"""

import numpy as np
from scipy import ndimage

FAINT = 0.05
CLEAR = 0.10
STRONG = 0.25


def soft(x):
    return ndimage.gaussian_filter(x, (4, 4, 0))


def terms(x):
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    one = np.ones_like(r)
    return np.stack(
        [one, r, g, b, r * r, g * g, b * b, r * g, r * b, g * b]
        + [r**3, g**3, b**3, r * r * g, r * r * b, g * g * r, g * g * b]
        + [b * b * r, b * b * g, r * g * b],
        axis=-1,
    )


def recolored(old, new):
    """把整张一起走样的颜色还原回上一张的样子。真改了的地方对不上这个变法，越对不上越不算数。"""
    was = soft(old)[::6, ::6].reshape(-1, 3)
    now = terms(soft(new)[::6, ::6].reshape(-1, 3))
    trust = np.ones(len(now), np.float32)
    for _ in range(12):
        fit, *_ = np.linalg.lstsq(
            now * trust[:, None], was * trust[:, None], rcond=None
        )
        trust = 1 / (1 + (np.abs(now @ fit - was).max(axis=1) / 0.03) ** 2)
    return np.clip(terms(new) @ fit, 0, 1).astype(np.float32)


def changed(old, new):
    """两张同样大小的图（高、宽、3，0 到 1），回一张 0 到 1 的蒙版；看不出改了哪一块就回 None。"""
    gap = np.abs(soft(new) - soft(old)).max(axis=2)
    lab, n = ndimage.label(gap > CLEAR)
    if n == 0:
        return None
    ids = np.arange(1, n + 1)
    peak = ndimage.maximum(gap, lab, ids)
    size = ndimage.sum(gap - CLEAR, lab, ids)
    # 改动本来就不明显的（黑夜里的黑猫），留最明显的那处，不能因此把整张换掉
    good = peak >= max(min(STRONG, peak.max()), 0.7 * peak.max())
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
    even = recolored(old, new)
    mask = changed(old, even)
    if mask is None:
        return even
    # 新东西用千问画的颜色；它周围没变的地方用还原过的，免得贴回去有一圈艳的
    gap = np.abs(soft(even) - soft(old)).max(axis=2)
    fresh = np.clip((gap - FAINT) / (CLEAR - FAINT), 0, 1)
    fresh = ndimage.gaussian_filter(fresh, 2)[..., None]
    mask = mask[..., None]
    return old * (1 - mask) + (even * (1 - fresh) + new * fresh) * mask
