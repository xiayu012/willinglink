// 手机里存着的旧页面来要已经不存在的脚本时，next.config.ts 把这一份给它：自己重新打开一次，换成新页面（一分钟内最多一次）。
(function () {
  try {
    if (Date.now() - Number(sessionStorage.getItem("fg_stale") || 0) < 60000) return;
    sessionStorage.setItem("fg_stale", String(Date.now()));
    location.reload();
  } catch (e) {}
})();
