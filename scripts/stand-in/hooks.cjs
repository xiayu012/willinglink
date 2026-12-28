// 替身用的四处换件，只在 scripts/stand-in 里生效，网站代码一个字不改：
// next/server 的 after（请求之外调不了）、server-only、postgres（只放行查法条，见 gate.cjs）、google-auth-library（发信钥匙是假的）。
const { registerHooks } = require("node:module");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const to = (f) => ({ url: pathToFileURL(path.join(__dirname, f)).href, shortCircuit: true });
registerHooks({
  resolve(spec, context, next) {
    if (spec === "next/server") return to("next-server.cjs");
    if (spec === "server-only") return to("empty.cjs");
    if (spec === "postgres" && !context.parentURL?.endsWith("/stand-in/gate.cjs")) return to("db.cjs");
    if (spec === "google-auth-library") return to("mail.cjs");
    return next(spec, context);
  },
});
