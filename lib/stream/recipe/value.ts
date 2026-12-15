// 一次判断：一个人看一张作品时留下的全部动作。只记在这张作品上，不给人建档案。

/** 一次「看过」：离开这张时记下的全部判断。 */
export type Judgment = {
  artifactId: string;
  dwellMs: number;
  /** 离开时的划动速度 px/ms（正数），没有就 0 */
  velocity?: number;
  liked?: boolean;
  saved?: boolean;
  shared?: boolean;
  /** 划走后又翻回来看 */
  revisited?: boolean;
  /** 截图或想存图（桌面截图快捷键、长按 / 右键图片） */
  captured?: boolean;
};

/** mine = 从被留下的一张往下造的；control = 库存（按词库新画的）；pool = 早先的记录里还有 */
export type Arm = "mine" | "pool" | "control";
