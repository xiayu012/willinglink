// 招的药房：AI 是医生，代码是药房（jimmy 2026-12-27 同意试做）。AI 用自己的话要招，代码按意思翻，只挡掉法律上不可能的。
// 招写在 rows/ 里，每个文件 `export default [...] satisfies Lever[]`；翻招在 find.ts。

/** 和 workers/gmail/law-sweeps/ 里 where 的键一字不差。 */
export const STATES = [
  "Alabama", "Alaska", "American Samoa", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia",
  "Florida", "Georgia", "Guam", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland",
  "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey",
  "New Mexico", "New York", "North Carolina", "North Dakota", "Northern Mariana Islands", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
  "Puerto Rico", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "U.S. Virgin Islands", "Utah", "Vermont",
  "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
] as const;
export type State = (typeof STATES)[number];

export type Lever = {
  id: string;
  /** 2-3 plain sentences: what it does, when a person wants it, what happens if the other side stays silent. */
  text: string;
  /** silence：不理本身就吃亏；around：绕过他，不用他点头；above：找人压他。 */
  kind: "silence" | "around" | "above";
  /** 用之前得先知道什么。 */
  needs: string[];
  /** 哪里有。read: false 的没读过原文，不能当法律用。 */
  holds: "anywhere" | Partial<Record<State, { cite: string; url: string; read: boolean; note?: string }>>;
  risk?: string;
  /** 哪只手去办：send, ask_people, fill_form, agency complaint, vote, self。 */
  how?: string;
  /** 哪个功能或法条扫描里摘的。 */
  from: string[];
};
