// google-auth-library 的替身：发信钥匙不在环境里，给一个假的，让发信那一步走到闸前（gate.cjs、run.ts 拦下并给回执）。
exports.OAuth2Client = class { setCredentials() {} async getAccessToken() { return { token: "stand-in" }; } };
