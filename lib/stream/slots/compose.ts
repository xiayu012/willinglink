/** 他判断过多少张时，他自己的账和全站的账各占一半。 */
const HALF_WAY = 40;

/** 他自己的账占多少：0 = 全按全站的，越接近 1 越按他的。 */
export function ownShare(judgedCount: number): number {
  return judgedCount / (judgedCount + HALF_WAY);
}
