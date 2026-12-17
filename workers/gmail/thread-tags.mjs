// 邮件线上的标签（升级接力 FG-ES、邀请计数 FG-GA）。单独放一个文件：网页（浏览器端）也要用，不能带进 node:crypto。
export const newEscalationRef = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const escalationTag = (ref) => `[FG-ES-${ref}]`;
export const newGroupRef = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const groupTag = (ref) => `[FG-GA-${ref}]`;
