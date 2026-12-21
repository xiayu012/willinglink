// 页面程序接手之前（网慢、断线）人就开始打字的情况（2026-12-21 线上撞见：脚本没下载成功，字打进去了，发送键一直是灰的）。
// 这一小段写在页面里，跟着页面一起到，不靠别的脚本：
//   提前按发送或回车：先记着，页面接手后替他发出去；
//   页面脚本下载失败：把已经打的字存好，自动刷新一次（一分钟内最多一次，免得断网时来回刷）。
export const TYPED = "fg-typed";
const RELOADED = "fg-early-reload";

export const EARLY = `(function(){
var w=window,d=document;if(w.__fgEarly)return;w.__fgEarly={ready:false,send:false};
function box(){return d.querySelector('[data-brain-input]')}
function ours(t){var b=box();return b&&t&&t.closest&&t.closest('form')===b.closest('form')}
d.addEventListener('submit',function(e){if(w.__fgEarly.ready||!ours(e.target))return;e.preventDefault();hold()},true);
d.addEventListener('keydown',function(e){if(w.__fgEarly.ready||e.target!==box()||e.key!=='Enter'||e.shiftKey||e.isComposing)return;e.preventDefault();hold()},true);
function hold(){var b=box();if(!b||!b.value.trim())return;w.__fgEarly.send=true;var s=b.closest('form').querySelector('button[type=submit]');if(s)s.textContent='One moment…'}
w.addEventListener('error',function(e){var t=e.target;if(w.__fgEarly.ready||!t||t.tagName!=='SCRIPT'||String(t.src).indexOf('/_next/')<0)return;
try{var last=Number(sessionStorage.getItem('${RELOADED}')||0);if(Date.now()-last<60000)return;sessionStorage.setItem('${RELOADED}',String(Date.now()));
var b=box();if(b&&b.value)sessionStorage.setItem('${TYPED}',JSON.stringify({text:b.value,send:w.__fgEarly.send}));location.reload()}catch(x){}},true);
})()`;

type Early = { ready: boolean; send: boolean };

/** 页面接手时调一次：拿回他已经打的字，和他是不是已经按过发送。 */
export function takeEarly(box: HTMLTextAreaElement | null): { text: string; send: boolean } {
  const early = (window as unknown as { __fgEarly?: Early }).__fgEarly;
  let saved: { text?: string; send?: boolean } = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(TYPED) ?? "{}");
    sessionStorage.removeItem(TYPED);
  } catch {}
  const text = box?.value || saved.text || "";
  const send = Boolean(text.trim() && (early?.send || saved.send));
  if (early) {
    early.ready = true;
    early.send = false;
  }
  return { text, send };
}
