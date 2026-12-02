import fs from 'node:fs';

const htmlPath = 'dist/index.html';
let html = fs.readFileSync(htmlPath, 'utf8');

html = html.replace(
  'content="width=device-width, initial-scale=1, shrink-to-fit=no"',
  'content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no"'
);

const splashCss =
  '<style id="pwa-splash-style">' +
  '#pwa-splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#F5F5F7;color:#111113;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;transition:opacity .2s ease;}' +
  '#pwa-splash .halo{width:108px;height:108px;border-radius:54px;background:#E6F5F6;border:1.5px solid #85CCD1;display:flex;align-items:center;justify-content:center;margin-bottom:18px;}' +
  '#pwa-splash img{width:82px;height:82px;border-radius:41px;}' +
  '#pwa-splash .name{font-size:26px;font-weight:800;letter-spacing:-0.5px;}' +
  '#pwa-splash .bar{width:64px;height:4px;border-radius:99px;background:#E6F5F6;margin-top:24px;overflow:hidden;position:relative;}' +
  '#pwa-splash .bar::after{content:"";position:absolute;inset:0;width:45%;border-radius:99px;background:#85CCD1;animation:cc-slide 1.1s ease-in-out infinite;}' +
  '@keyframes cc-slide{0%{transform:translateX(-110%);}100%{transform:translateX(240%);}}' +
  '@media (prefers-color-scheme:dark){#pwa-splash{background:#0E0E10;color:#F4F4F5;}#pwa-splash .halo,#pwa-splash .bar{background:#162B2E;}}' +
  '@media (prefers-reduced-motion:reduce){#pwa-splash .bar::after{animation:none;width:100%;}}' +
  '</style>';

const headTags = [
  '<meta name="mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default"/>',
  '<meta name="apple-mobile-web-app-title" content="CoinCollector"/>',
  '<link rel="manifest" href="./manifest.json"/>',
  '<link rel="apple-touch-icon" href="./apple-touch-icon.png"/>',
  '<style id="pwa-viewport-lock">html,body,#root{height:100%;height:100dvh;max-height:100dvh;overflow:hidden;overscroll-behavior:none;}</style>',
  splashCss,
  '<noscript><style>#pwa-splash{display:none}</style></noscript>',
].join('');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${headTags}</head>`);
}

const splashMarkup =
  '<div id="pwa-splash" aria-label="Loading CoinCollector"><div class="halo"><img src="./icon-192.png" alt=""/></div><div class="name">CoinCollector</div><div class="bar"></div></div>';

if (!html.includes('id="pwa-splash"')) {
  html = html.replace('<div id="root"></div>', `<div id="root"></div>${splashMarkup}`);
}

const swScript =
  "<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js');});}</script>";

if (!html.includes("serviceWorker.register('./sw.js')")) {
  html = html.replace('</body>', `${swScript}</body>`);
}

fs.writeFileSync(htmlPath, html);
