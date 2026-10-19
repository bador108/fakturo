// Critical CSS lives in the initial <head>, before fonts and client bundles load.
export const PWA_LAUNCH_CSS = `
html { background: #fffcf6; color-scheme: light; }
.pwa-launch, .pwa-route-loading { background: #fffcf6; color: #0c0c0e; font-family: Arial, Helvetica, sans-serif; }
.pwa-launch {
  display: none; position: fixed; inset: 0; z-index: 20000; overflow: hidden;
  pointer-events: none; opacity: 1; transition: opacity 240ms ease;
  animation: pwa-launch-failsafe 0s 8s forwards;
}
@media (display-mode: standalone) { .pwa-launch { display: block; } }
.pwa-launch[data-standalone="true"] { display: block; }
.pwa-launch[data-leaving="true"] { opacity: 0; }
.pwa-launch .pwa-launch-brand { transition: transform 240ms ease, filter 240ms ease; }
.pwa-launch[data-leaving="true"] .pwa-launch-brand { transform: translate(-50%, -50%) translateY(-8px) scale(1.04); filter: blur(1.5px); }
.pwa-route-loading { position: relative; min-height: 100vh; min-height: 100dvh; overflow: hidden; }
.pwa-launch-brand {
  position: absolute; top: 46%; left: 50%; width: min(320px, calc(100% - 32px));
  text-align: center; transform: translate(-50%, -50%); isolation: isolate;
}
.pwa-intro-bloom {
  position: absolute; top: -40px; left: 50%; width: 310px; height: 310px;
  margin-left: -155px; border-radius: 50%; z-index: -1; opacity: .55;
  background: radial-gradient(circle, #d7f2df 0%, #eaf6e8 35%, #fffcf600 71%);
}
.pwa-intro-symbol { position: relative; width: 244px; height: 244px; margin: 0 auto; }
.pwa-intro-symbol svg { display: block; width: 244px; height: 244px; overflow: visible; }
.pwa-intro-piece { transform-box: view-box; transform-origin: 50% 50%; }
.pwa-intro-glint { opacity: 0; }
.pwa-intro-spark { position: absolute; width: 5px; height: 5px; border-radius: 1px; background: #86c99b; opacity: 0; }
.pwa-intro-spark-a { left: 26px; top: 65px; --dx: -6px; --dy: -13px; }
.pwa-intro-spark-b { right: 20px; top: 97px; --dx: 14px; --dy: -6px; width: 3px; height: 3px; }
.pwa-intro-spark-c { right: 54px; bottom: 36px; --dx: 9px; --dy: 12px; width: 4px; height: 4px; }
.pwa-launch-name { display: flex; justify-content: center; margin: -31px 0 0; font-size: 43px; line-height: 52px; font-weight: 700; letter-spacing: -2.1px; }
.pwa-launch-name span { display: inline-block; }
.pwa-intro-tagline { margin: 13px 0 0; font-size: 13px; letter-spacing: .15px; line-height: 22px; color: #758178; }
.pwa-launch-brand[data-animate="true"] { --intro-duration: 2400ms; }
.pwa-launch-brand[data-animate="true"] :is(.pwa-intro-piece, .pwa-intro-bloom, .pwa-intro-glint, .pwa-intro-spark, .pwa-launch-name span, .pwa-intro-tagline) {
  animation-duration: var(--intro-duration); animation-iteration-count: 1; animation-fill-mode: both;
}
.pwa-launch-brand[data-animate="true"] .pwa-intro-piece-0 { animation-name: pwa-intro-stem; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-piece-1 { animation-name: pwa-intro-bar; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-piece-2 { animation-name: pwa-intro-tip; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-bloom { animation-name: pwa-intro-bloom; animation-timing-function: ease-in-out; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-glint { animation-name: pwa-intro-glint; animation-timing-function: cubic-bezier(.32,0,.27,1); }
.pwa-launch-brand[data-animate="true"] .pwa-intro-spark { animation-name: pwa-intro-spark; animation-timing-function: ease-out; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-spark-b { animation-delay: 45ms; }
.pwa-launch-brand[data-animate="true"] .pwa-intro-spark-c { animation-delay: 90ms; }
.pwa-launch-brand[data-animate="true"] .pwa-launch-name span { animation-name: pwa-intro-letter; animation-timing-function: cubic-bezier(.16,1,.3,1); }
.pwa-launch-brand[data-animate="true"] .pwa-intro-tagline { animation-name: pwa-intro-tagline; animation-timing-function: ease-out; }
@keyframes pwa-intro-stem {
  0%, 7% { opacity: 0; transform: translate(-116px,90px) rotate(-15deg); filter: blur(3px); }
  22% { opacity: 1; transform: translate(6px,-4px) rotate(1deg); filter: blur(0); }
  29%, 100% { opacity: 1; transform: none; filter: blur(0); }
}
@keyframes pwa-intro-bar {
  0%, 12% { opacity: 0; transform: translate(136px,-35px) rotate(10deg); filter: blur(3px); }
  27% { opacity: 1; transform: translate(-7px,1px) rotate(-1deg); filter: blur(0); }
  34%, 100% { opacity: 1; transform: none; filter: blur(0); }
}
@keyframes pwa-intro-tip {
  0%, 17% { opacity: 0; transform: translate(34px,125px) rotate(-12deg); filter: blur(2px); }
  32% { opacity: 1; transform: translate(-2px,-7px) rotate(1deg); filter: blur(0); }
  39%, 100% { opacity: 1; transform: none; filter: blur(0); }
}
@keyframes pwa-intro-bloom { 0% { opacity: 0; transform: scale(.6); } 20% { opacity: .85; transform: scale(1); } 58%, 100% { opacity: .55; transform: scale(1.06); } }
@keyframes pwa-intro-letter { 0%, 29% { opacity: 0; transform: translateY(15px); filter: blur(3px); } 43%, 100% { opacity: 1; transform: none; filter: blur(0); } }
@keyframes pwa-intro-tagline { 0%, 43% { opacity: 0; transform: translateY(5px); } 56%, 100% { opacity: 1; transform: none; } }
@keyframes pwa-intro-glint {
  0%, 38% { opacity: 0; transform: translateX(-380px) skewX(-18deg); }
  40% { opacity: .8; transform: translateX(-380px) skewX(-18deg); }
  55% { opacity: .8; transform: translateX(680px) skewX(-18deg); }
  56%, 100% { opacity: 0; transform: translateX(680px) skewX(-18deg); }
}
@keyframes pwa-intro-spark {
  0%, 28% { opacity: 0; transform: translate(0,0) rotate(0) scale(.2); }
  36% { opacity: .7; transform: translate(var(--dx),var(--dy)) rotate(45deg) scale(1); }
  58%, 100% { opacity: 0; transform: translate(calc(var(--dx) * 1.8),calc(var(--dy) * 1.8)) rotate(70deg) scale(.3); }
}
@keyframes pwa-launch-failsafe { to { visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  .pwa-launch, .pwa-launch .pwa-launch-brand { transition: none; }
  .pwa-launch-brand[data-animate="true"] :is(.pwa-intro-piece, .pwa-intro-bloom, .pwa-intro-glint, .pwa-intro-spark, .pwa-launch-name span, .pwa-intro-tagline) { animation: none; }
}
`
