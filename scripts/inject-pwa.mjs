import fs from 'node:fs';

const htmlPath = 'dist/index.html';
let html = fs.readFileSync(htmlPath, 'utf8');

html = html.replace(
  'content="width=device-width, initial-scale=1, shrink-to-fit=no"',
  'content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no"'
);

const headTags = [
  '<meta name="mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default"/>',
  '<meta name="apple-mobile-web-app-title" content="CoinCollector"/>',
  '<link rel="manifest" href="./manifest.json"/>',
  '<link rel="apple-touch-icon" href="./apple-touch-icon.png"/>',
  '<style id="pwa-viewport-lock">html,body,#root{height:100%;height:100dvh;max-height:100dvh;overflow:hidden;overscroll-behavior:none;}</style>',
].join('');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${headTags}</head>`);
}

const swScript =
  "<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js');});}</script>";

if (!html.includes("serviceWorker.register('./sw.js')")) {
  html = html.replace('</body>', `${swScript}</body>`);
}

fs.writeFileSync(htmlPath, html);
