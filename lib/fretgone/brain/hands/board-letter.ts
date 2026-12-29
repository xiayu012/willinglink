// 紧急维修的小手：告诉 AI 这个工具是什么、怎么开，给董事会的信由它自己写（2026-12-29）。
// 原来整封写死，AI 改不了，只好对用户说“这封信哪里不对”。页面上他从自己邮箱发的那封还用原来的字（lib/fretgone/emergency/board-letter.ts）。
export const TOOL = {
  name: "repair_board_letter",
  description: "Ask a board to let our AI send the repair company when an owner reports an emergency. Call it for what the tool is and how it is turned on, then write the board the letter with write_letter.",
  parameters: { type: "object", properties: {} },
} as const;

export function run(): Record<string, unknown> {
  return {
    what_it_is: [
      "When something in the common areas breaks, an owner reports it and our AI sends the association's own repair company right away. No director has to be on call.",
      "It belongs to the board: a repair it sends for is the association asking, for its common areas.",
      "The board can set the most one repair may cost without a separate vote.",
    ],
    how_it_is_turned_on: "The board's reply to a letter turns nothing on. To turn it on, this person sends the letter on our emergency repairs page (https://fretgone.com/#emergency-plan-preview) from their own email, and the directors fill in their repair company there.",
  };
}
