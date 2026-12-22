// 图片信息流用的小图标，全部我们自己画的（老板 2026-12-22：风格不变，外观自己的，不跟别家撞）。
// 用法跟以前的图标库一样：size、strokeWidth、fill、className。
import type { ReactNode, SVGProps } from "react";

type Props = Omit<SVGProps<SVGSVGElement>, "children"> & {
  size?: number | string;
  strokeWidth?: number | string;
};

function make(name: string, draw: ReactNode) {
  const Icon = ({
    size = 24,
    strokeWidth = 2,
    fill = "none",
    ...rest
  }: Props) => (
    <svg
      fill={fill}
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}
      {...rest}
    >
      {draw}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
}

/** 心：圆一点、底尖短一点 */
export const Heart = make(
  "Heart",
  <path d="M12 20.2c-4.6-3.1-8.6-6.3-8.6-10.4 0-2.6 2-4.6 4.4-4.6 1.8 0 3.3 1 4.2 2.6.9-1.6 2.4-2.6 4.2-2.6 2.4 0 4.4 2 4.4 4.6 0 4.1-4 7.3-8.6 10.4Z" />
);
/** 下载：箭头落进一个圆角的托盘 */
export const Download = make(
  "Download",
  <>
    <path d="M12 3.8v10.4" />
    <path d="m7.8 10.4 4.2 4.2 4.2-4.2" />
    <path d="M4.2 14.8v2.6c0 1.6 1.3 2.8 2.8 2.8h10c1.5 0 2.8-1.2 2.8-2.8v-2.6" />
  </>
);
/** 举报：旗杆加一面飘的三角旗 */
export const Flag = make(
  "Flag",
  <>
    <path d="M5.5 21V3.8" />
    <path d="M5.5 4.6c2.6-1.4 5 .9 7.6 0 1.9-.7 3.4-.9 5.4-.2l-2.6 4.9 2.6 4.8c-2-.7-3.5-.5-5.4.2-2.6.9-5-1.4-7.6 0" />
  </>
);
/** 首页：尖顶小房子，门是圆拱 */
export const House = make(
  "House",
  <>
    <path d="M3.4 11.2 12 4.2l8.6 7" />
    <path d="M5.8 9.6V19c0 .7.5 1.2 1.2 1.2h10c.7 0 1.2-.5 1.2-1.2V9.6" />
    <path d="M10 20.2v-3.7a2 2 0 0 1 4 0v3.7" />
  </>
);
/** 个人：圆头加半圆肩 */
export const User = make(
  "User",
  <>
    <circle cx="12" cy="8.2" r="3.7" />
    <path d="M4.6 20.4c.6-3.9 3.7-6.3 7.4-6.3s6.8 2.4 7.4 6.3" />
  </>
);
/** 两个人 */
export const Users = make(
  "Users",
  <>
    <circle cx="9.2" cy="8.6" r="3.3" />
    <path d="M2.8 19.8c.5-3.4 3.1-5.5 6.4-5.5s5.9 2.1 6.4 5.5" />
    <path d="M15.4 5.6a3.2 3.2 0 0 1 0 6.1" />
    <path d="M17.6 14.6c2 .6 3.3 2.4 3.6 5.2" />
  </>
);
/** 发现：圆里一根菱形指针 */
export const Compass = make(
  "Compass",
  <>
    <circle cx="12" cy="12" r="8.8" />
    <path d="m15.6 8.4-2 5.2-5.2 2 2-5.2Z" />
  </>
);
/** 直播：一个点，两边各两道弧 */
export const Radio = make(
  "Radio",
  <>
    <circle cx="12" cy="12" r="1.8" />
    <path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4" />
    <path d="M5.4 5.4a9.3 9.3 0 0 0 0 13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2" />
  </>
);
export const ChevronDown = make(
  "ChevronDown",
  <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
);
export const ChevronUp = make(
  "ChevronUp",
  <path d="m6.5 14.5 5.5-5.5 5.5 5.5" />
);
/** 发送：向上的箭头 */
export const ArrowUp = make(
  "ArrowUp",
  <>
    <path d="M12 19.4V5.2" />
    <path d="m6.4 10.6 5.6-5.6 5.6 5.6" />
  </>
);
export const Check = make("Check", <path d="m4.8 12.6 4.6 4.6 9.8-10" />);
/** 复制：两张错开的圆角卡片 */
export const Copy = make(
  "Copy",
  <>
    <rect height="11.5" rx="2.4" width="11.5" x="8.7" y="8.7" />
    <path d="M15.3 5.6V5.2c0-1.1-.9-2-2-2H5.2c-1.1 0-2 .9-2 2v8.1c0 1.1.9 2 2 2h.4" />
  </>
);
/** 公开：地球 */
export const Globe = make(
  "Globe",
  <>
    <circle cx="12" cy="12" r="8.8" />
    <path d="M3.4 12h17.2" />
    <path d="M12 3.2c2.3 2.4 3.4 5.4 3.4 8.8s-1.1 6.4-3.4 8.8c-2.3-2.4-3.4-5.4-3.4-8.8s1.1-6.4 3.4-8.8Z" />
  </>
);
/** 九宫格 */
export const Grid3x3 = make(
  "Grid3x3",
  <>
    <rect height="16.4" rx="3" width="16.4" x="3.8" y="3.8" />
    <path d="M9.3 3.8v16.4M14.7 3.8v16.4M3.8 9.3h16.4M3.8 14.7h16.4" />
  </>
);
/** 转圈 */
export const LoaderCircle = make(
  "LoaderCircle",
  <path d="M20.6 12a8.6 8.6 0 1 1-6.1-8.2" />
);
/** 锁：圆角锁身，钥匙孔 */
export const Lock = make(
  "Lock",
  <>
    <rect height="10" rx="2.6" width="15" x="4.5" y="10.5" />
    <path d="M7.8 10.5V7.8a4.2 4.2 0 0 1 8.4 0v2.7" />
    <path d="M12 14.6v2" />
  </>
);
/** 菜单：三道，中间那道短 */
export const Menu = make("Menu", <path d="M4 6.5h16M4 12h11M4 17.5h16" />);
/** 话筒 */
export const Mic = make(
  "Mic",
  <>
    <rect height="11" rx="3.2" width="6.4" x="8.8" y="3" />
    <path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0" />
    <path d="M12 18v3" />
  </>
);
/** 笔：斜着，笔尖一小截 */
export const Pencil = make(
  "Pencil",
  <>
    <path d="M15.6 4.6a2.2 2.2 0 0 1 3.1 0l.7.7a2.2 2.2 0 0 1 0 3.1L9 18.8l-4.6 1 1-4.6Z" />
    <path d="m13.8 6.4 3.8 3.8" />
  </>
);
export const Plus = make("Plus", <path d="M12 4.8v14.4M4.8 12h14.4" />);
export const X = make("X", <path d="m6.2 6.2 11.6 11.6M17.8 6.2 6.2 17.8" />);
