"""改图模型每次都把整张重画一遍，别处会带一点点走样，连改几次就看得出来。
这里比出它真正改了哪些地方，只留那些，别处用回上一张，一个像素不动。

不用给框：听话的模型看不见图，框是猜的，猜偏了白大衣就贴不回来（2026-12-26 线上试出来的）。

夜里的图上，改图模型每次都把整张的颜色弄艳一截，满树红叶都算“变了”，接连改几次越来越艳
（2026-12-26 线上连改八次试出来的）。这一截对整张是同一个变法，所以先算出它、还原回去，再比。
"""

import numpy as np
from PIL import Image
from scipy import ndimage

FAINT = 0.05
CLEAR = 0.10
STRONG = 0.25
# 整张一起走样不会差过这么多
DRIFT = 0.15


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
    """把整张一起走样的颜色还原回上一张的样子。真改了的地方对不上这个变法，越对不上越不算数。

    差得远的地方就是真改了，既不拿来算这个变法，也不去还原它：灰围裙改成红的，
    红色全图只有这一处，会被当成走样又还原成灰的（2026-12-26 写实图试出来的）。
    """
    far = np.abs(soft(new) - soft(old)).max(axis=2)
    drift = 1 / (1 + (far / DRIFT) ** 4)
    was = soft(old)[::6, ::6].reshape(-1, 3)
    now = terms(soft(new)[::6, ::6].reshape(-1, 3))
    likely = drift[::6, ::6].reshape(-1).astype(np.float32)
    trust = likely
    for _ in range(12):
        fit, *_ = np.linalg.lstsq(
            now * trust[:, None], was * trust[:, None], rcond=None
        )
        off = np.abs(now @ fit - was).max(axis=1)
        trust = likely / (1 + (off / 0.03) ** 2)
    back = (terms(new) @ fit - new) * drift[..., None]
    return np.clip(new + back, 0, 1).astype(np.float32)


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
    good = peak >= min(STRONG, peak.max())
    # 跟改得最多的那一块比，不跟最扎眼的一小点比：袖子上一条反光变亮，
    # 就把怀里换成的白兔子丢了（2026-12-26 动漫图试出来的）
    most = np.argmax(np.where(good, size * peak, 0))
    good &= peak >= 0.7 * peak[most]
    # 小零碎不要；一次加三只鸟，三只差不多大，都留
    keep = ids[good & (size >= 0.15 * size[good].max())]
    mask = np.isin(lab, keep)
    # 黑猫蹲在暗处，头那一截差得不明显：改动四周的淡变化一起带上
    faint, _ = ndimage.label(gap > FAINT)
    boxes = ndimage.find_objects(lab)
    for i in keep:
        rows, cols = boxes[i - 1]
        # 往外看多远跟着它自己的大小走：只看固定的 60 点，暗处的红大衣改成蓝的，
        # 右半边和下摆还留着红，边上一刀切（2026-12-26 线上写实图试出来的）
        far = max(60, max(rows.stop - rows.start, cols.stop - cols.start) // 2)
        near = (
            slice(max(0, rows.start - far), rows.stop + far),
            slice(max(0, cols.start - far), cols.stop + far),
        )
        # 隔着一条黑褶子的袖子也是它的一部分：挨得很近就算连着
        reach = ndimage.binary_dilation(mask[near], iterations=20)
        touching = np.unique(faint[near][reach])
        mask[near] |= np.isin(faint[near], touching[touching > 0])
    mask = ndimage.binary_fill_holes(ndimage.binary_dilation(mask, iterations=20))
    return np.clip(ndimage.gaussian_filter(mask.astype(np.float32), 8), 0, 1)


def keep_changed(old, new):
    even = recolored(old, new)
    mask = changed(old, even)
    if mask is None:
        return even, np.zeros(even.shape[:2], np.float32)
    # 新东西用改图模型画的颜色；它周围没变的地方用还原过的，免得贴回去有一圈艳的
    gap = np.abs(soft(even) - soft(old)).max(axis=2)
    fresh = np.clip((gap - FAINT) / (CLEAR - FAINT), 0, 1)
    fresh = ndimage.gaussian_filter(fresh, 2)[..., None]
    full = mask[..., None]
    return old * (1 - full) + (even * (1 - fresh) + new * fresh) * full, mask


def resized(x, width, height):
    """一个颜色一个颜色地缩放，不先压成 256 级。"""
    return np.stack(
        [
            np.asarray(
                Image.fromarray(x[..., i].astype(np.float32)).resize(
                    (width, height), Image.LANCZOS
                )
            )
            for i in range(x.shape[2])
        ],
        axis=-1,
    ).clip(0, 1)


def closer(image, mask):
    """改了的那一块，四周多带一点（画的时候看得见旁边），放大到画图模型习惯的一百万像素左右。"""
    high, wide = mask.shape
    ys, xs = np.nonzero(mask > 0.5)
    if len(ys) == 0:
        ys, xs = np.array([0, high - 1]), np.array([0, wide - 1])

    def span(lo, hi, limit):
        size = min(limit, max(384, int((hi - lo) * 1.5)))
        start = min(max(0, (lo + hi - size) // 2), limit - size)
        return int(start), int(size)

    left, w = span(xs.min(), xs.max() + 1, wide)
    top, h = span(ys.min(), ys.max() + 1, high)
    grow = (1024 * 1024 / (w * h)) ** 0.5
    fit = lambda n: max(512, round(n * grow / 64) * 64)
    part = image[top : top + h, left : left + w]
    return resized(part, fit(w), fit(h)), (left, top, w, h)


def put_back(image, mask, patch, box):
    left, top, w, h = box
    out = image.copy()
    where = (slice(top, top + h), slice(left, left + w))
    soft_mask = mask[where][..., None]
    out[where] = image[where] * (1 - soft_mask) + resized(patch, w, h) * soft_mask
    return out
