// Critical CSS lives in the initial <head>, before fonts and client bundles load.
export const PWA_LAUNCH_CSS = `
html { background: #fffcf6; color-scheme: light; }
.pwa-launch, .pwa-route-loading {
  background: #fffcf6;
  color: #0c0c0e;
  font-family: Arial, Helvetica, sans-serif;
}
.pwa-launch {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 20000;
  overflow: hidden;
  pointer-events: none;
  opacity: 1;
  transition: opacity 240ms ease;
  animation: pwa-launch-failsafe 0s 8s forwards;
}
@media (display-mode: standalone) {
  .pwa-launch { display: block; }
}
.pwa-launch[data-standalone="true"] { display: block; }
.pwa-launch[data-leaving="true"] { opacity: 0; }
.pwa-route-loading { position: relative; min-height: 100vh; min-height: 100dvh; }
.pwa-launch-brand {
  position: absolute;
  top: 46%;
  left: 50%;
  width: min(280px, calc(100% - 48px));
  text-align: center;
  transform: translate(-50%, -50%);
}
.pwa-launch-mark {
  position: relative;
  width: 88px;
  height: 88px;
  margin: 0 auto;
  animation: pwa-launch-float 2.8s ease-in-out infinite;
}
.pwa-launch-mark::before {
  content: '';
  position: absolute;
  inset: -42px;
  border-radius: 50%;
  background: radial-gradient(circle, #dcfce7 0%, #eaf6e9 32%, transparent 70%);
  z-index: -1;
}
.pwa-launch-mark img {
  display: block;
  width: 88px;
  height: 88px;
  border-radius: 22px;
  box-shadow: 0 12px 30px -14px #13291b40;
}
.pwa-launch-name {
  margin: 22px 0 0;
  font-size: 30px;
  line-height: 36px;
  font-weight: 700;
  letter-spacing: -1px;
}
.pwa-launch-progress { position: absolute; top: 174px; left: 0; right: 0; display: flex; justify-content: center; gap: 6px; }
.pwa-launch-progress span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #15803d;
  animation: pwa-launch-dot 1.2s ease-in-out infinite;
}
.pwa-launch-progress span:nth-child(2) { animation-delay: 150ms; }
.pwa-launch-progress span:nth-child(3) { animation-delay: 300ms; }
.pwa-launch-label { position: absolute; top: 193px; left: 0; right: 0; margin: 0; font-size: 13px; line-height: 20px; color: #64736a; }
@keyframes pwa-launch-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes pwa-launch-dot { 0%, 80%, 100% { opacity: .3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
@keyframes pwa-launch-failsafe { to { visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  .pwa-launch { transition: none; }
  .pwa-launch-mark, .pwa-launch-progress span { animation: none; }
}
`
