import fs from 'node:fs';

const htmlPath = 'dist/index.html';
let html = fs.readFileSync(htmlPath, 'utf8');

const headTags = [
  '<meta name="mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default"/>',
  '<meta name="apple-mobile-web-app-title" content="CoinCollector"/>',
  '<link rel="manifest" href="./manifest.json"/>',
  '<link rel="apple-touch-icon" href="./apple-touch-icon.png"/>',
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
