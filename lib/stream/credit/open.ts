import "server-only";

/**
 * 对谁收钱。先只对老板自己开着试，别人看到的跟以前一样（老板 2026-12-21）。
 * STREAM_PAY：没设就是谁都不收；写几个编号（逗号隔开）就只对他们；写 everyone 就对所有人。
 */
const told = () => process.env.STREAM_PAY?.trim() ?? "";
export const payingEveryone = () => told() === "everyone";
export const paying = (visitor: string) =>
  payingEveryone() ||
  told()
    .split(",")
    .some((v) => v.trim() !== "" && v.trim() === visitor);
