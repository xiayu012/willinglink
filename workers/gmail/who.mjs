import { createHash, createHmac } from 'node:crypto';

// 邮件那边告诉网站“这是谁寄的”时带的签名：网页接口是公开的，不签名就谁都能冒名翻别人的记录。
export const signWho = (who, secret = process.env.FEATURE_PIPELINE_SECRET || '') =>
  secret && who ? createHmac('sha256', secret).update(`who:${who}`).digest('hex').slice(0, 24) : '';
export const hashIp = (ip) => (ip && ip !== 'unknown' ? createHash('sha256').update(`ip:${ip}`).digest('hex').slice(0, 16) : '');
