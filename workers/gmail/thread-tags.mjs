// 邮件线上的标签（升级接力 FG-ES、邀请计数 FG-GA）。单独放一个文件：网页（浏览器端）也要用，不能带进 node:crypto。
const random = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const newEscalationRef = random;
// 收信的是小区以外的人（施工方、县里、保险代理）：业主密送我们，对方看不到我们的地址。编号带固定开头，到期那封换一种写法。
export const OUTSIDE_PREFIX = 'x0x';
export const newOutsideRef = () => `${OUTSIDE_PREFIX}${random().slice(0, 6)}`;
export const escalationTag = (ref) => `[FG-ES-${ref}]`;
export const newGroupRef = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const groupTag = (ref) => `[FG-GA-${ref}]`;
