// 口味模型：每张画好的图是一串数字（图像特征），他的判断是分数。
// 用最简单的统计（核岭回归，不是 AI 看图下判断）学「他喜欢的方向」，
// 并用「逐张预测」验证：预测第 k 张时只用前 k-1 张，预测越来越准才叫越刷越趋近。

export type Sample = { vec: number[]; score: number };

const dot = (a: number[], b: number[]) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    s += a[i] * b[i];
  }
  return s;
};

/** 解 (A) x = b，A 对称正定（A = K + λI），高斯消元。 */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(M[r][c]) > Math.abs(M[p][c])) {
        p = r;
      }
    }
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-9;
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / d;
      if (f !== 0) {
        for (let k = c; k <= n; k++) {
          M[r][k] -= f * M[c][k];
        }
      }
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) {
      s -= M[r][k] * x[k];
    }
    x[r] = s / (M[r][r] || 1e-9);
  }
  return x;
}

export type Taste = { predict: (vec: number[]) => number };

/** 用这些样本学一个口味：预测一张新图他会给几分。 */
export function fitTaste(samples: Sample[], lambda = 1): Taste {
  const n = samples.length;
  if (n === 0) {
    return { predict: () => 0 };
  }
  const mean = samples.reduce((s, x) => s + x.score, 0) / n;
  const K = samples.map((a, i) =>
    samples.map((b, j) => dot(a.vec, b.vec) + (i === j ? lambda : 0))
  );
  const alpha = solve(
    K,
    samples.map((x) => x.score - mean)
  );
  return {
    predict: (vec) =>
      mean + samples.reduce((s, x, i) => s + alpha[i] * dot(vec, x.vec), 0),
  };
}

/** 排序质量：随机取一张「喜欢的」和一张「不喜欢的」，预测把喜欢的排前面的概率（0.5 = 瞎猜）。 */
export function auc(preds: { p: number; positive: boolean }[]): number | null {
  const pos = preds.filter((x) => x.positive);
  const neg = preds.filter((x) => !x.positive);
  if (pos.length === 0 || neg.length === 0) {
    return null;
  }
  let wins = 0;
  for (const a of pos) {
    for (const b of neg) {
      wins += a.p > b.p ? 1 : a.p === b.p ? 0.5 : 0;
    }
  }
  return wins / (pos.length * neg.length);
}

export type TasteReport = {
  n: number;
  positives: number;
  /** 逐张预测的整体 AUC，以及前后两半，后半比前半高 = 在越来越准 */
  auc: number | null;
  firstHalf: number | null;
  secondHalf: number | null;
};

/** 逐张验证：按时间顺序，每 step 张重学一次，用学到的去预测接下来的 step 张。 */
export function progressiveReport(
  samples: Sample[],
  positiveAt = 1,
  warmup = 25,
  step = 10
): TasteReport {
  const preds: { p: number; positive: boolean }[] = [];
  for (let start = warmup; start < samples.length; start += step) {
    const taste = fitTaste(samples.slice(0, start));
    for (const s of samples.slice(start, start + step)) {
      preds.push({ p: taste.predict(s.vec), positive: s.score >= positiveAt });
    }
  }
  const half = Math.floor(preds.length / 2);
  return {
    n: samples.length,
    positives: samples.filter((s) => s.score >= positiveAt).length,
    auc: auc(preds),
    firstHalf: auc(preds.slice(0, half)),
    secondHalf: auc(preds.slice(half)),
  };
}
